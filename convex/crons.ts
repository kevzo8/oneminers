import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Coin network data from BackPoW, then a history snapshot from it.
crons.hourly("backpow coins", { minuteUTC: 5 }, internal.backpow.importCoins, {});
crons.hourly("market snapshot", { minuteUTC: 20 }, internal.market.takeSnapshot, {});

// The ASIC list (new models, specs, price ranges) changes slowly: once a day.
crons.daily("backpow miners", { hourUTC: 3, minuteUTC: 15 }, internal.backpow.importMiners, {});

// Sellers must keep their link to minerpicks.com; re-check every week.
crons.weekly("partner link re-check", { dayOfWeek: "monday", hourUTC: 2, minuteUTC: 0 }, internal.partnerLink.recheckAll, {});

crons.interval("asicprofit sync", { minutes: 15 }, internal.asicprofit.sync, { limit: 80 });
crons.daily("youtube video sync", { hourUTC: 4, minuteUTC: 50 }, internal.youtube.sync, { limit: 80 });
crons.daily("external API sources", { hourUTC: 5, minuteUTC: 10 }, internal.externalSources.syncAll, {});

export default crons;
