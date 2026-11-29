const { fn, col, literal, Op } = require("sequelize");
const client = require("../util/database");
const Link = require("../models/link");
const Click = require("../models/click");
const { createLinkWithUniqueCode } = require("../util/generate_code");


const getIndexPage = (req, res, next) => {
    res.render('home');
}


const parseExpiry = (value, tzOffset) => {
    if (!value) return null;
    const asIfUtc = Date.parse(`${value}Z`);
    if (Number.isNaN(asIfUtc)) return undefined;
    return new Date(asIfUtc + (Number(tzOffset) || 0) * 60 * 1000);
}

const shortenLink = async (req, res, next) => {
    try {
        // The form field is called "url", the model column is targetUrl.
        const { url: targetUrl, alias, expiresAt: rawExpiry, tzOffset } = req.body;
        const values = { url: targetUrl, alias, expiresAt: rawExpiry };

        const expiresAt = parseExpiry(rawExpiry, tzOffset);
        if (expiresAt === undefined) {
            return res.status(400).render('home', {
                error: 'That expiry date is not valid.',
                errorField: 'expiresAt',
                values,
            });
        }

        const link = await createLinkWithUniqueCode(targetUrl, expiresAt)
        const host = req.get('host');

        // Shape expected by views/home.ejs: { code, shortUrl, targetUrl, expiresAt|null }
        res.status(201).render('home', {
            result: {
                code: link.code,
                shortUrl: `${req.protocol}://${host}/${link.code}`,
                targetUrl: link.targetUrl,
                expiresAt: link.expiresAt,
            },
            host,
        });
    } catch (error) {
        next(error)
    }

}

const getErrorPage = (req, res, next) => {
    res.render('error')
}

const STATS_WINDOW_DAYS = 30; // the chart on the page shows the last 30 days
const TOP_REFERRERS = 5;

const getStatsPage = async (req, res, next) => {
    try {
        const { code } = req.params;

        const link = await Link.findOne({ where: { code } });
        if (!link) {
            return res.status(404).render('error', { status: 404, code });
        }

        const since = new Date(Date.now() - STATS_WINDOW_DAYS * 24 * 60 * 60 * 1000);

        //Optimize Query
        const [dayRows, referrerRows] = await Promise.all([
            //GROUP BY day
            Click.findAll({
                attributes: [
                    [fn('DATE', col('clickedAt')), 'day'],
                    [fn('COUNT', col('id')), 'count'],
                ],
                where: { linkId: link.id, clickedAt: { [Op.gte]: since } },
                group: ['day'],
                order: [[literal('day'), 'ASC']],
                raw: true,
            }),
            // Top N sources, highest first. A NULL referrer means "direct or unknown".
            Click.findAll({
                attributes: [
                    'referrer',
                    [fn('COUNT', col('id')), 'count'],
                ],
                where: { linkId: link.id },
                group: ['referrer'],
                order: [[literal('count'), 'DESC']],
                limit: TOP_REFERRERS,
                raw: true,
            }),
        ]);

        res.render('stats', {
            link: {
                code: link.code,
                shortUrl: `${req.protocol}://${req.get('host')}/${link.code}`,
                targetUrl: link.targetUrl,
                clickCount: link.clickCount,
                expiresAt: link.expiresAt,
                createdAt: link.createdAt,
            },
            clicksByDay: dayRows.map((r) => ({
                day: r.day instanceof Date ? r.day.toISOString().slice(0, 10) : String(r.day).slice(0, 10),
                count: Number(r.count),
            })),
            referrers: referrerRows.map((r) => ({ referrer: r.referrer, count: Number(r.count) })),
        });
    } catch (error) {
        next(error);
    }
}

// "https://news.ycombinator.com/item?id=1" -> "news.ycombinator.com". Bad or missing header -> null (shown as "Direct or unknown").
const referrerHost = (header) => {
    if (!header) return null;
    try {
        return new URL(header).hostname.slice(0, 255);
    } catch {
        return null;
    }
}

// GET /:code - the click itself. Look up, check expiry, record the visit, redirect.
const redirectToTarget = async (req, res, next) => {
    try {
        const { code } = req.params;

        //get the link with code
        const link = await Link.findOne({ where: { code } });
        if (!link) {
            return res.status(404).render('error', { status: 404, code });
        }
        //check if the link is expired or not
        if (link.expiresAt && link.expiresAt <= new Date()) {
            return res.status(410).render('error', { status: 410, code });
        }

        try {
              await client.transaction(async (t) => {
                await link.increment('clickCount', { transaction: t }); // UPDATE ... SET clickCount = clickCount + 1
                await Click.create({
                    linkId: link.id,
                    referrer: referrerHost(req.get('referer')),
                    userAgent: (req.get('user-agent') || '').slice(0, 512) || null,
                }, { transaction: t });
            });
        } catch (trackingError) {
            console.error(`Could not record click for ${code}:`, trackingError);
        }


        res.redirect(302, link.targetUrl);
    } catch (error) {
        next(error);
    }
}

module.exports = { getIndexPage, shortenLink, getErrorPage, getStatsPage, redirectToTarget };