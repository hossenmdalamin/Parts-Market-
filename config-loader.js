// Select a Supabase project by host. Local hosts NEVER fall back to production config.
(function () {
  const host = String(location.hostname || "").toLowerCase();
  const isPrivateLan =
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host);
  const isLocal =
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    isPrivateLan;

  const configFile = isLocal ? "./config.local.js" : "./config.js";
  document.write('<script src="' + configFile + '"><\/script>');

  if (isLocal) {
    window.addEventListener("error", function (event) {
      if (String(event.filename || "").includes("config.local.js")) {
        console.error(
          "Parts Market local mode: config.local.js is missing. " +
          "Create it from config.local.example.js and use the local Supabase anon key. " +
          "Production credentials are intentionally not used on local hosts."
        );
      }
    }, true);
  }
})();
