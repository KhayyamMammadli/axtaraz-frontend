// The unit suite uses the development fixtures, never the live inventory.
process.env.NODE_ENV = "development";
process.env.AXTAR_LOCAL_SAMPLES = "1";
require.extensions[".css"] = module => { module.exports = {}; };
