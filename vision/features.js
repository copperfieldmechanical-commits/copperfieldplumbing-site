// Shared by the catalogue indexer and the in-browser scanner.
function buildEncoder(tf, model) {
  return tf.model({inputs:model.inputs, outputs:['conv_pw_7_relu','conv_pw_11_relu','conv_pw_13_relu'].map(name=>model.getLayer(name).output)});
}
function encodePart(tf, encoder, pixels) {
  return tf.tidy(()=>{
    const x=pixels.toFloat().div(127.5).sub(1).expandDims(0);
    const layers=encoder.predict(x);
    return Array.from(tf.concat(layers.map(layer=>{
      const vector=layer.mean([1,2]).flatten();
      return vector.div(vector.norm().maximum(1e-8));
    })).dataSync());
  });
}
if(typeof module!=='undefined') module.exports={buildEncoder,encodePart};
