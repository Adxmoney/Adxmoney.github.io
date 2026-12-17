(function () {
  var native = window.AdxNativePush;
  if (!native) return;
  window.FreeApp = window.FreeApp || {};
  window.FreeApp.push = {
    getId: function () { return Promise.resolve(native.getId()); },
    login: function (id) { return Promise.resolve(native.login(String(id))); },
    logout: function () { return Promise.resolve(native.logout()); },
    permission: function () { return native.permission(); },
    request: function () { return Promise.resolve(native.request()); }
  };
  window.dispatchEvent(new Event("freeappready"));
})();
