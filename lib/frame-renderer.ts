export interface DecodedFrame {
  source: ImageBitmap | HTMLImageElement;
  width: number;
  height: number;
  isBitmap: boolean;
}

export interface FrameDrawParams {
  frameA: DecodedFrame | null;
  indexA: number;
  frameB: DecodedFrame | null;
  indexB: number;
  blend: number;
  isLight: boolean;
  isMobile: boolean;
  navHeightCss: number;
  dpr: number;
}

export interface FrameRenderer {
  mode: 'webgl' | '2d';
  resize: (width: number, height: number) => void;
  draw: (params: FrameDrawParams) => void;
  resetTextures: () => void;
  dispose: () => void;
}

const VERTEX_SHADER_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  v_uv.y = 1.0 - v_uv.y;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_texA;
uniform sampler2D u_texB;
uniform float u_blend;
uniform vec4 u_rectA;
uniform vec4 u_rectB;
uniform vec3 u_bgColor;
uniform float u_hasA;
uniform float u_hasB;

vec4 sampleFrame(sampler2D tex, vec2 uv, vec4 rect, float hasTex) {
  if (hasTex < 0.5) {
    return vec4(u_bgColor, 0.0);
  }
  vec2 local = (uv - rect.xy) / rect.zw;
  if (local.x < 0.0 || local.x > 1.0 || local.y < 0.0 || local.y > 1.0) {
    return vec4(u_bgColor, 0.0);
  }
  return vec4(texture2D(tex, local).rgb, 1.0);
}

void main() {
  vec4 colA = sampleFrame(u_texA, v_uv, u_rectA, u_hasA);
  vec4 colB = sampleFrame(u_texB, v_uv, u_rectB, u_hasB);

  vec3 outA = mix(u_bgColor, colA.rgb, colA.a);
  vec3 outB = mix(u_bgColor, colB.rgb, colB.a);
  gl_FragColor = vec4(mix(outA, outB, u_blend), 1.0);
}
`;

function computeNormalizedRect(
  imgW: number,
  imgH: number,
  canvasW: number,
  canvasH: number,
  isMobile: boolean,
  navHeightCss: number,
  dpr: number
): [number, number, number, number] {
  if (imgW <= 0 || imgH <= 0 || canvasW <= 0 || canvasH <= 0) {
    return [0, 0, 1, 1];
  }

  if (isMobile) {
    const navOffset = Math.round(navHeightCss * dpr);
    const availH = Math.max(1, canvasH - navOffset);
    const scale = Math.min(canvasW / imgW, availH / imgH);
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const dx = (canvasW - drawW) / 2;
    const dy = navOffset;
    return [dx / canvasW, dy / canvasH, drawW / canvasW, drawH / canvasH];
  }

  // Desktop: cover anchored to top (dy = 0) so heads are never cut off
  const scale = Math.max(canvasW / imgW, canvasH / imgH);
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const dx = (canvasW - drawW) / 2;
  return [dx / canvasW, 0, drawW / canvasW, drawH / canvasH];
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createTexture(gl: WebGLRenderingContext): WebGLTexture | null {
  const tex = gl.createTexture();
  if (!tex) return null;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return tex;
}

function tryCreateWebGLRenderer(
  canvas: HTMLCanvasElement,
  onContextLost: () => void
): FrameRenderer | null {
  const opts: WebGLContextAttributes = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  };

  const gl =
    (canvas.getContext('webgl2', opts) as WebGLRenderingContext | null) ??
    (canvas.getContext('webgl', opts) as WebGLRenderingContext | null);

  if (!gl) return null;

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const tex0 = createTexture(gl);
  const tex1 = createTexture(gl);
  if (!tex0 || !tex1) {
    if (tex0) gl.deleteTexture(tex0);
    if (tex1) gl.deleteTexture(tex1);
    gl.deleteProgram(program);
    return null;
  }

  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteTexture(tex0);
    gl.deleteTexture(tex1);
    gl.deleteProgram(program);
    return null;
  }

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );

  const aPos = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

  const uTexA = gl.getUniformLocation(program, 'u_texA');
  const uTexB = gl.getUniformLocation(program, 'u_texB');
  const uBlend = gl.getUniformLocation(program, 'u_blend');
  const uRectA = gl.getUniformLocation(program, 'u_rectA');
  const uRectB = gl.getUniformLocation(program, 'u_rectB');
  const uBgColor = gl.getUniformLocation(program, 'u_bgColor');
  const uHasA = gl.getUniformLocation(program, 'u_hasA');
  const uHasB = gl.getUniformLocation(program, 'u_hasB');

  gl.uniform1i(uTexA, 0);
  gl.uniform1i(uTexB, 1);

  const slots: [
    { tex: WebGLTexture; index: number; width: number; height: number },
    { tex: WebGLTexture; index: number; width: number; height: number },
  ] = [
    { tex: tex0, index: -1, width: 0, height: 0 },
    { tex: tex1, index: -1, width: 0, height: 0 },
  ];

  let viewW = Math.max(1, canvas.width);
  let viewH = Math.max(1, canvas.height);
  let lost = false;

  const handleLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    onContextLost();
  };

  canvas.addEventListener('webglcontextlost', handleLost, false);

  const uploadToSlot = (
    slotIdx: 0 | 1,
    frame: DecodedFrame,
    frameIndex: number
  ) => {
    const slot = slots[slotIdx];
    if (slot.index === frameIndex) return;

    gl.activeTexture(slotIdx === 0 ? gl.TEXTURE0 : gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, slot.tex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      frame.source
    );
    slot.index = frameIndex;
    slot.width = frame.width;
    slot.height = frame.height;
  };

  return {
    mode: 'webgl',
    resize(width: number, height: number) {
      viewW = Math.max(1, width);
      viewH = Math.max(1, height);
      if (!lost) {
        gl.viewport(0, 0, viewW, viewH);
      }
    },
    draw(params: FrameDrawParams) {
      if (lost) return;

      const {
        frameA,
        indexA,
        frameB,
        indexB,
        blend,
        isLight,
        isMobile,
        navHeightCss,
        dpr,
      } = params;

      // Ping-pong slot swap so advancing (10,11) -> (11,12) only uploads frame 12
      if (frameA && frameB && indexA !== indexB) {
        if (slots[0].index === indexB && slots[1].index !== indexB) {
          const tmp = slots[0];
          slots[0] = slots[1];
          slots[1] = tmp;
        } else if (slots[1].index === indexA && slots[0].index !== indexA) {
          const tmp = slots[0];
          slots[0] = slots[1];
          slots[1] = tmp;
        }
      }

      if (frameA && indexA >= 0) {
        uploadToSlot(0, frameA, indexA);
      }
      if (frameB && indexB >= 0 && indexB !== indexA) {
        uploadToSlot(1, frameB, indexB);
      }

      const hasA = slots[0].index >= 0;
      const hasB = Boolean(frameB && indexB !== indexA && slots[1].index >= 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, slots[0].tex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, slots[1].tex);

      const rectA = hasA
        ? computeNormalizedRect(
            slots[0].width,
            slots[0].height,
            viewW,
            viewH,
            isMobile,
            navHeightCss,
            dpr
          )
        : [0, 0, 1, 1];
      const rectB = hasB
        ? computeNormalizedRect(
            slots[1].width,
            slots[1].height,
            viewW,
            viewH,
            isMobile,
            navHeightCss,
            dpr
          )
        : rectA;

      if (isLight) {
        gl.uniform3f(uBgColor, 1.0, 1.0, 1.0);
      } else {
        gl.uniform3f(uBgColor, 0.0392, 0.0392, 0.0392); // #0A0A0A
      }

      gl.uniform1f(uHasA, hasA ? 1.0 : 0.0);
      gl.uniform1f(uHasB, hasB ? 1.0 : 0.0);
      gl.uniform1f(uBlend, hasB ? Math.min(1, Math.max(0, blend)) : 0.0);
      gl.uniform4f(uRectA, rectA[0], rectA[1], rectA[2], rectA[3]);
      gl.uniform4f(uRectB, rectB[0], rectB[1], rectB[2], rectB[3]);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    resetTextures() {
      slots[0].index = -1;
      slots[1].index = -1;
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', handleLost, false);
      if (!lost) {
        gl.deleteTexture(slots[0].tex);
        gl.deleteTexture(slots[1].tex);
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
      }
    },
  };
}

function createCanvas2DRenderer(canvas: HTMLCanvasElement): FrameRenderer | null {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;

  let viewW = Math.max(1, canvas.width);
  let viewH = Math.max(1, canvas.height);

  const drawSingle = (
    frame: DecodedFrame,
    isMobile: boolean,
    navHeightCss: number,
    dpr: number
  ) => {
    const [rx, ry, rw, rh] = computeNormalizedRect(
      frame.width,
      frame.height,
      viewW,
      viewH,
      isMobile,
      navHeightCss,
      dpr
    );
    ctx.drawImage(
      frame.source,
      rx * viewW,
      ry * viewH,
      rw * viewW,
      rh * viewH
    );
  };

  return {
    mode: '2d',
    resize(width: number, height: number) {
      viewW = Math.max(1, width);
      viewH = Math.max(1, height);
    },
    draw(params: FrameDrawParams) {
      const {
        frameA,
        frameB,
        indexA,
        indexB,
        blend,
        isLight,
        isMobile,
        navHeightCss,
        dpr,
      } = params;

      ctx.globalAlpha = 1;
      ctx.fillStyle = isLight ? '#FFFFFF' : '#0A0A0A';
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      if (frameA) {
        drawSingle(frameA, isMobile, navHeightCss, dpr);
      }
      if (frameB && indexB !== indexA && blend > 0.01) {
        ctx.globalAlpha = Math.min(1, Math.max(0, blend));
        drawSingle(frameB, isMobile, navHeightCss, dpr);
        ctx.globalAlpha = 1;
      }
    },
    resetTextures() {
      // No GPU texture cache in 2D mode
    },
    dispose() {
      // Nothing to release in 2D mode
    },
  };
}

export function createFrameRenderer(
  canvas: HTMLCanvasElement,
  onContextLost: () => void,
  force2D = false
): FrameRenderer | null {
  if (force2D) {
    return createCanvas2DRenderer(canvas);
  }
  return (
    tryCreateWebGLRenderer(canvas, onContextLost) ??
    createCanvas2DRenderer(canvas)
  );
}
