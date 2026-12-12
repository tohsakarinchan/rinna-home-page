import {
  Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
  TextureLoader, VideoTexture, WebGLRenderer, RepeatWrapping, Vector2, Vector3, Vector4,
} from 'three'

const vertex = /* glsl */ `
  varying vec2 point;
  void main() {
    point = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`

const fragment = /* glsl */ `
  varying vec2 point;
  uniform sampler2D surface, clouds, figure, handMask, region;
  uniform vec2 viewport;
  uniform vec3 earth;
  uniform vec4 art;
  uniform vec4 motion;
  uniform float gold, clock, seed, detail;
  uniform vec3 view;

  vec2 figureUv(vec2 p) { return vec2(p.x / 1920., 1. - p.y / 1080.); }
  // Longitude wraps every turn. Keep mipmap derivatives continuous across atan's cut.
  vec4 sampleGlobe(sampler2D map, vec2 uv) {
    vec2 dx = dFdx(uv);
    vec2 dy = dFdy(uv);
    dx.x -= floor(dx.x + .5);
    dy.x -= floor(dy.x + .5);
    // Feather the texture edges at the international date line.
    float offset = fract(uv.x + .5) - .5;
    const float seam = .004;
    if (abs(offset) < seam) {
      vec2 edge = vec2(uv.x - offset, uv.y);
      vec4 west = textureGrad(map, edge - vec2(seam, 0.), dx, dy);
      vec4 east = textureGrad(map, edge + vec2(seam, 0.), dx, dy);
      return mix(west, east, smoothstep(-seam, seam, offset));
    }
    return textureGrad(map, uv, dx, dy);
  }

  void main() {
    vec2 pixel = vec2(point.x, 1. - point.y) * viewport;
    vec4 result = vec4(0.);
    vec2 model = (pixel - art.xy) / art.zw;
    if (motion.x > .001 && all(greaterThanEqual(model, vec2(0.))) && all(lessThanEqual(model, vec2(1.)))) {
      vec2 p = model * vec2(1920., 1080.);
      float weight = texture2D(handMask, figureUv(p)).r;
      float a = -motion.y * weight;
      vec2 pivot = vec2(1303., 950.);
      vec2 offset = p - pivot;
      p = pivot + mat2(cos(a), sin(a), -sin(a), cos(a)) * offset;
      result = texture2D(figure, figureUv(p));
      result.a *= motion.x;
    }

    vec2 disc = (pixel - earth.xy) / earth.z;
    disc.y = -disc.y;
    float d = length(disc);
    if (d < 1.066) {
      float depth = sqrt(max(0., 1. - d*d));
      vec3 normal = vec3(disc, depth);
      vec3 litFrom = normalize(vec3(-.585, .525, .615));
      float lit = max(0., dot(normal, litFrom));
      float tiltCos = cos(view.z), tiltSin = sin(view.z);
      vec2 turned = mat2(tiltCos, tiltSin, -tiltSin, tiltCos) * disc;
      float latitudeCos = cos(view.y), latitudeSin = sin(view.y);
      float y = turned.y * latitudeCos + depth * latitudeSin;
      float z = depth * latitudeCos - turned.y * latitudeSin;
      float longitude = atan(turned.x, z) / 6.283185 + .5 + view.x;
      float latitude = asin(clamp(y, -1., 1.)) / 3.141593 + .5;
      vec2 uv = vec2(longitude, latitude);
      vec3 land = sampleGlobe(surface, uv).rgb;
      if (detail > .001) {
        // The Honshu art plate uses the art team's orthographic origin, independent of the live camera.
        float phi = (latitude - .5) * 3.141593;
        float lam = (longitude - .5) * 6.283185 - radians(138.6);
        float east = cos(phi) * sin(lam);
        float north = sin(phi) * cos(radians(37.8)) - cos(phi) * cos(lam) * sin(radians(37.8));
        vec2 local = vec2(east, north * (1440. / 810.)) / .379 + .5;
        vec2 margin = smoothstep(vec2(0.), vec2(.13), min(local, 1. - local));
        land = mix(land, texture2D(region, clamp(local, 0., 1.)).rgb, detail * margin.x * margin.y);
      }
      float drift = clock * .000889 + seed * .034 + sin(latitude * 16. + seed * 13.) * (.003 + clock * .00009);
      vec2 cloudUv = vec2(longitude + drift, clamp(latitude + .004 * sin(longitude * 12.56637 + seed * 23. + clock * .13), 0., 1.));
      float cover = sampleGlobe(clouds, cloudUv).r;
      cover *= .86 + .14 * sin(longitude * 31.415927 + seed * 6. + clock * .21);
      vec3 color = mix(land * vec3(.88, .98, 1.10), vec3(.72, .84, .96), cover * motion.z);
      color *= .32 + .81 * pow(lit, .72);
      color += vec3(.045,.095,.18) * (1. - lit) + vec3(.11,.23,.38) * pow(1. - depth, 4.) * (.35 + lit);
      float rim = exp(-abs(d - 1.) * 66.);
      float arc = pow(max(0., dot(disc / max(d,.0001), normalize(vec2(-.87,.5)))), 5.);
      color += vec3(1., .74, .42) * rim * arc * gold;
      float edge = 1. - smoothstep(.997, 1.001, d);
      float air = exp(-max(0., d - 1.) * 78.) * (1. - smoothstep(1.035,1.066,d));
      vec3 halo = mix(vec3(.25,.51,.77), vec3(.97,.69,.39), clamp(gold * arc, 0., 1.));
      float alpha = max(edge, air * (.18 + .26 * lit + .18 * arc * gold));
      color = mix(halo, color, edge);
      float total = alpha + result.a * (1. - alpha);
      result = vec4((color * alpha + result.rgb * result.a * (1. - alpha)) / max(total,.0001), total);
    }
    gl_FragColor = result;
  }
`

export function createArcherRenderer(canvas, video, seed, ready, failed) {
  let renderer
  try { renderer = new WebGLRenderer({ canvas, alpha: true, premultipliedAlpha: false }) }
  catch { failed(); return }

  const figure = new VideoTexture(video)
  const camera = new OrthographicCamera()
  const geometry = new PlaneGeometry(2, 2)
  const uniforms = {
    figure: { value: figure },
    surface: { value: null }, clouds: { value: null }, handMask: { value: null },
    region: { value: null }, detail: { value: 0 },
    viewport: { value: new Vector2() }, view: { value: new Vector3() }, earth: { value: new Vector3() }, art: { value: new Vector4() },
    motion: { value: new Vector4() }, clock: { value: 0 }, seed: { value: seed }, gold: { value: 0 },
  }
  const material = new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms })
  const scene = new Scene()
  const plane = new Mesh(geometry, material)
  plane.frustumCulled = false
  scene.add(plane)
  let disposed = false
  let loaded = false
  const loader = new TextureLoader()
  const textures = Object.entries({ surface: 'earth.jpg', clouds: 'clouds.png', handMask: 'hand-mask.png' })
    .map(([key, file]) => loader.load('/archer/' + file, texture => {
      if (disposed) { texture.dispose(); return }
      texture.wrapS = RepeatWrapping
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      uniforms[key].value = texture
      if (uniforms.surface.value && uniforms.clouds.value && uniforms.handMask.value) {
        loaded = true
        ready()
      }
    }, undefined, () => { if (!disposed) failed() }))

  let regionTexture
  return {
    loadJapanDetail() {
      if (regionTexture) return
      regionTexture = loader.load('/archer/japan/honshu.webp', texture => {
        if (disposed) texture.dispose()
        else uniforms.region.value = texture
      }, undefined, () => { regionTexture = undefined })
    },
    resize(width, height) {
      const density = Math.min(devicePixelRatio, 1.6, Math.sqrt(3000000 / (width * height)))
      renderer.setPixelRatio(density)
      renderer.setSize(width, height, false)
      uniforms.viewport.value.set(width, height)
    },
    render(frame, time) {
      if (!loaded) return
      uniforms.earth.value.fromArray(frame.earth)
      uniforms.art.value.fromArray(frame.art)
      uniforms.motion.value.set(frame.portrait, frame.handAngle, frame.clouds, 0)
      uniforms.gold.value = frame.gold
      uniforms.detail.value = uniforms.region.value ? (frame.detail ?? 0) : 0
      uniforms.clock.value = time
      uniforms.view.value.set((frame.longitude ?? (128 + 3.6 * time)) / 360,
        (frame.latitude ?? 25) * Math.PI / 180, (frame.tilt ?? 5) * Math.PI / 180)
      renderer.render(scene, camera)
    },
    dispose() {
      disposed = true
      textures.forEach(texture => texture.dispose())
      regionTexture?.dispose()
      figure.dispose()
      geometry.dispose()
      material.dispose()
      renderer.dispose()
    },
  }
}
