const NodeCache = require("node-cache");
 
// Default TTL: 60 seconds, check expired items every 120 seconds
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });
 
const getCache = (key) => cache.get(key);
 
const setCache = (key, value, ttl) => {
  if (typeof ttl !== "undefined") {
    return cache.set(key, value, ttl);
  }
  return cache.set(key, value);
};
 
const deleteCache = (key) => cache.del(key);
 
const deleteCachePattern = (pattern) => {
  const keys = cache.keys();
  const matched = keys.filter((k) => k.includes(pattern));
  if (matched.length > 0) {
    cache.del(matched);
  }
};
 
const flushCache = () => cache.flushAll();
 
module.exports = {
  cache,
  getCache,
  setCache,
  deleteCache,
  deleteCachePattern,
  flushCache,
};
