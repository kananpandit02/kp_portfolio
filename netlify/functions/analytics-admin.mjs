import {makeAdmin} from '../lib/analytics.mjs';
export const config={path:'/api/analytics/admin',rateLimit:{windowLimit:8,windowSize:60,aggregateBy:['ip','domain']}};
export default makeAdmin();
