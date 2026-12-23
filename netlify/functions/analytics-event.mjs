import {makeEvent} from '../lib/analytics.mjs';
export const config={path:'/api/analytics/event',rateLimit:{windowLimit:40,windowSize:60,aggregateBy:['ip','domain']}};
export default makeEvent();
