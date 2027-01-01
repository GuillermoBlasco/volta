export const irisShader = `
  uniform sampler2D optics;
  uniform vec3 eyeLook;

  float catchlight(vec3 normal, vec2 offset, float width) {
    vec3 direction = vec3(offset, sqrt(1. - dot(offset, offset)));
    float t = clamp((distance(normal, direction) - .005) / (width - .005), 0., 1.);
    return 1. - t*t*t * (t * (6.*t - 15.) + 10.);
  }

  vec3 eyeColor(vec2 uv, vec3 normal, float wrap) {
    float light = .66 + .43 * wrap;
    if (all(equal(eyeLook, vec3(0.)))) return texture2D(iris, uv).rgb * light;
    bool reference = textureSize(iris, 0).x == 1280;
    vec2 center = vec2(uv.x < .5 ? .25 : .75, .5);
    vec2 delta = uv - center;
    float radius = length(delta * vec2(1280., 640.)) / (reference ? 94. : 121.);
    float size = 1. + .075 * eyeLook.y * (1. - smoothstep(1.08, 1.7, radius));
    vec2 p = center + delta / size;
    radius /= size;
    float detail = eyeLook.z;
    vec3 plate = texture2D(optics, p).rgb;
    float pupil = 1. - smoothstep(.49, .65, radius);
    float blend = max(smoothstep(0., .8, detail), pupil * smoothstep(0., .32, detail));
    vec3 color = mix(texture2D(iris, p).rgb, plate, blend);
    float pigment = smoothstep(.32, .405, radius) * (1. - smoothstep(.79, .963, radius));
    pigment *= 1. - smoothstep(.22, .58, color.b);
    vec3 tone = eyeLook.x > 0. ? plate * vec3(1.66, 2.4, 1.92) : color * vec3(.61, .67, .76);
    color = mix(color, tone, abs(eyeLook.x) * pigment) * light;
    float offset = reference ? -.115 : .265;
    float key = catchlight(normal, vec2(offset, .133), .092);
    float fill = catchlight(normal, vec2(offset + .102, .113), .043);
    float reflection = (1.65 * key + .65 * fill) * smoothstep(.23, .95, detail);
    return sqrt(color * color + vec3(.86, .93, 1.) * reflection);
  }
`;
