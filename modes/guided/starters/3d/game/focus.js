// Thin focus plane for the portrait. The depth buffer keeps the suit and foreground sharp.
export function portraitLens(T, renderer) {
  const target = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1), samples: 2 });
  const screen = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const size = new T.Vector2();
  const uniforms = {
    frame: { value: target.texture }, depthMap: { value: target.depthTexture },
    resolution: { value: size }, clip: { value: new T.Vector2() },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `
      varying vec2 v;
      uniform sampler2D frame, depthMap;
      uniform vec2 resolution, clip;
      void main() {
        float depth = texture2D(depthMap, v).r;
        float distanceZ = clip.x * clip.y / (clip.y - depth * (clip.y - clip.x));
        float blur = smoothstep(2.85, 6.5, distanceZ);
        vec3 c = texture2D(frame, v).rgb;
        if(blur > .01) {
          vec2 d = vec2(0., blur * .006 * resolution.y);
          float total = 1.;
          for (int i = 1; i <= 18; ++i) {
            d = mat2(-.73737, .67549, -.67549, -.73737) * d;
            vec2 uv = v + d / resolution * sqrt(float(i)/18.);
            if (texture2D(depthMap, uv).r < depth - .009) continue;
            vec3 tap = texture2D(frame, uv).rgb;
            float weight = 1. + 4. * dot(tap, tap);
            c += tap * weight;
            total += weight;
          }
          c /= total;
        }
        vec2 p = 2. * v - 1.;
        c *= 1. - .38 * smoothstep(.20, 1.8, dot(p,p));
        c *= 1. - .32 * blur;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))-.5)*.026;
      }`,
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
  return {
    draw(scene, view) {
      renderer.getDrawingBufferSize(size);
      size.multiplyScalar(Math.min(1, Math.sqrt(1300000 / (size.x * size.y)))).floor();
      target.setSize(size.x, size.y);
      uniforms.clip.value.set(view.near, view.far);
      renderer.setRenderTarget(target);
      renderer.render(scene, view);
      const calls = renderer.info.render.calls;
      renderer.setRenderTarget(null);
      renderer.render(screen, camera);
      return calls;
    },
    get bytes() { return target.width * target.height * 8 * (1 + target.samples); },
    release() { target.setSize(1, 1); },
  };
}
