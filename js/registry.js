(function () {
  const crafts = [];
  const byId = new Map();

  window.KANUN = {
    crafts,
    register(craft) {
      if (!craft || !craft.id || byId.has(craft.id)) return;
      byId.set(craft.id, craft);
      crafts.push(craft);
    },
    get(id) {
      return byId.get(id);
    },
  };
})();
