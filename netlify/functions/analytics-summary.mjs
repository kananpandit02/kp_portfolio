import {makeSummary} from '../lib/analytics.mjs';
export const config={path:'/api/analytics/summary',rateLimit:{windowLimit:40,windowSize:60,aggregateBy:['ip','domain']}};
export default makeSummary();
