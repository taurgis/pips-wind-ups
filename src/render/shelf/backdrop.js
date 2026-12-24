/**
 * @file The picture of the room behind Pip. The room stands still, so it is drawn
 * once, copied to a texture as large as the canvas, and from then on that one
 * picture is laid behind him in every frame. What moves in the room is drawn
 * over it.
 */

import { FramebufferTexture, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2 } from 'three';

export function createBackdrop(renderer) {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // The colours of the copy as they are. While it fades in, the page shows through.
  const paper = new ShaderMaterial({
    uniforms: { uPrint: { value: null }, uFade: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
    fragmentShader: 'uniform sampler2D uPrint; uniform float uFade; varying vec2 vUv; void main() { gl_FragColor = vec4( texture2D( uPrint, vUv ).rgb * uFade, uFade ); }',
    depthTest: false,
    depthWrite: false,
  });
  const sheet = new Mesh(new PlaneGeometry(2, 2), paper);
  sheet.frustumCulled = false;
  scene.add(sheet);

  let texture = null;
  /** The key of the room that the texture holds. */
  let of = null;
  const size = new Vector2();

  function free() {
    texture?.dispose();
    texture = null;
    of = null;
  }

  function print(behind) {
    renderer.clear();
    renderer.render(behind.scene, behind.camera);
    renderer.getDrawingBufferSize(size);
    if (texture?.image.width !== size.x || texture.image.height !== size.y) {
      free();
      texture = new FramebufferTexture(size.x, size.y);
    }
    renderer.copyFramebufferToTexture(texture);
    paper.uniforms.uPrint.value = texture;
    of = behind.key;
  }

  return {
    /**
     * Fill the canvas with the room, ready for Pip to be drawn over it.
     * @param {{ scene: any, moving: any, camera: any, key: string, fade: number }} behind
     */
    draw(behind) {
      if (of !== behind.key) print(behind);
      renderer.clear();
      paper.uniforms.uFade.value = behind.fade;
      renderer.render(scene, camera);
      if (behind.moving && behind.fade >= 1) {
        renderer.clearDepth();
        renderer.render(behind.moving, behind.camera);
      }
      renderer.clearDepth();
    },
    /** Draw it anew the next time: the canvas may have come back empty. */
    forget() { of = null; },
    /** Give the texture back: a level is being played, or the size changed. */
    free,
    dispose() {
      free();
      sheet.geometry.dispose();
      paper.dispose();
    },
  };
}
