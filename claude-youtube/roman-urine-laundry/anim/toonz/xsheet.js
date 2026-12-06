// OpenToonz script (toonzscript, JavaScript): build an xsheet from SPEC and save it as a scene.
// anim/toonz.py puts `var SPEC = {...};` above this file and runs it headless with
// `OpenToonz <file>.toonzscript`. SPEC:
//   { "scene": "/abs/out.tnz",
//     "columns": [ { "name": "face", "path": "/abs/face..png",          // a level: image sequence or .pli
//                    "cells": [1, 1, 2, 2, ...],                         // drawing per frame (0 = empty)
//                    "vectorize": { "threshold": 8, "accuracy": 9, ... },   // optional: raster → vector
//                    "pli": "/abs/face.pli" } ] }                         // where the vector level is saved
// Each column is one level, its cells the exposure: the timing sheet of hand-drawn animation.

function exposeColumn(scene, col, index) {
  var level;
  if (col.vectorize) {
    var raw = new Level();
    raw.load(col.path);
    var v = new CenterlineVectorizer();
    for (var k in col.vectorize) v[k] = col.vectorize[k];
    var vec = v.vectorize(raw);
    vec.save(col.pli);
    level = scene.loadLevel(col.name, col.pli);
  } else {
    level = scene.loadLevel(col.name, col.path);
  }
  var held = 0;
  for (var r = 0; r < col.cells.length; r++) {
    var fid = col.cells[r];
    if (fid > 0) { scene.setCell(r, index, level, fid); held++; }
  }
  print("column " + index + " " + col.name + ": " + level.frameCount + " drawings, " + held + " frames exposed");
}

var scene = new Scene();
for (var i = 0; i < SPEC.columns.length; i++) exposeColumn(scene, SPEC.columns[i], i);
scene.save(SPEC.scene);
print("XSHEET_OK " + scene.toString());
