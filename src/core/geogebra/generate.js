import { coordinateDecimals, geoFields } from '../../config/geogebra.js';

function fingerprint(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
}

export function generateScript(tiles, width, height, options) {
  const scale = options.coordinateScale / Math.max(width, height);
  const round = value => Number(value.toFixed(coordinateDecimals));
  const rows = tiles.map(({ vertices, type, edge, group }) => [
    group, edge ? 45 : type === 0 ? 185 : 132,
    vertices.map(([x, y]) => [round((x - width / 2) * scale), round((height / 2 - y) * scale)]),
  ]);
  const data = rows.map(row => JSON.stringify(row)).join(',\n    ');
  const renderOptions = Object.keys(geoFields).map(key => options[key]);
  const namespace = options.prefix + 'G' + fingerprint(data + JSON.stringify(renderOptions));
  return `// ArtyGebra P3 composition. Paste into a GeoGebra button's JavaScript On Click script.
(function (api) {
  var rows = [
    ${data}
  ];
  var prefix = "${namespace}";
  var state = prefix + "Cursor";
  var signature = "ArtyGebra " + prefix;
  var asynchronous = typeof setTimeout === "function";
  if (!api.exists(state)) {
    if (!api.evalCommand(state + " = 0")) return;
    api.setCaption(state, signature);
    api.setVisible(state, false);
    api.setLabelVisible(state, false);
  }
  if (String(api.getCaption(state)) !== signature) return;
  var cursor = api.getValue(state);
  if (cursor < 0 || cursor >= rows.length || cursor !== Math.floor(cursor)) return;
  api.setValue(state, -1);

  function render(index) {
    var row = rows[index];
    var name = prefix + row[0] + "T" + index;
    var points = [];
    var i;
    if (api.exists(name)) throw new Error("ArtyGebra polygon name is occupied: " + name);
    for (i = 0; i < 4; i++) {
      points[i] = name + "P" + i;
      if (api.exists(points[i])) throw new Error("ArtyGebra point name is occupied: " + points[i]);
    }
    var created = [];
    try {
      for (i = 0; i < 4; i++) {
        var coordinate = row[2][i];
        var position = coordinate[0].toFixed(${coordinateDecimals}) + "," + coordinate[1].toFixed(${coordinateDecimals});
        if (!api.evalCommand(points[i] + " = (" + position + ")")) {
          throw new Error("ArtyGebra could not create a point");
        }
        created.push(points[i]);
        api.setVisible(points[i], ${options.points});
        api.setLabelVisible(points[i], false);
      }
      var labels = api.evalCommandGetLabels(name + " = Polygon(" + points.join(",") + ")");
      if (!labels || !api.exists(name)) throw new Error("ArtyGebra could not create a polygon");
      api.setColor(name, row[1], row[1], row[1]);
      api.setFilling(name, ${options.opacity});
      api.setLineThickness(name, ${options.border});
      api.setLabelVisible(name, false);
      labels = String(labels).split(",");
      for (i = 0; i < labels.length; i++) {
        if (labels[i] !== name) {
          api.setLabelVisible(labels[i], false);
          api.setVisible(labels[i], false);
        }
      }
    } catch (error) {
      if (api.exists(name)) api.deleteObject(name);
      for (i = created.length - 1; i >= 0; i--) api.deleteObject(created[i]);
      throw error;
    }
  }

  function batch() {
    if (!api.exists(state) || String(api.getCaption(state)) !== signature || api.getValue(state) !== -1) return;
    var end = Math.min(rows.length, cursor + ${options.batch});
    try {
      for (; cursor < end; cursor++) render(cursor);
      if (cursor < rows.length && asynchronous) {
        try {
          setTimeout(batch, ${options.delay});
          return;
        } catch (timerError) {
          asynchronous = false;
        }
      }
    } catch (error) {
      api.setValue(state, cursor);
      throw error;
    }
    // Timerless runtimes resume at this cursor on the next button click.
    api.setValue(state, cursor);
  }
  batch();
})(ggbApplet);
`;
}
