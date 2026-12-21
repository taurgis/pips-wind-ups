/**
 * @file STUB for package A2: a floor and a mat.
 *
 * @type {import('../../contracts.js').Room}
 */
import { Group, Mesh, MeshLambertMaterial, BoxGeometry } from 'three';

const playroom = {
  background: 0xf6e2bd,
  build(cols, rows) {
    const group = new Group();
    const floor = new Mesh(new BoxGeometry(30, 0.2, 30), new MeshLambertMaterial({ color: 0xe8c48f }));
    floor.position.y = -0.3;
    const mat = new Mesh(new BoxGeometry(cols + 0.3, 0.2, rows + 0.3), new MeshLambertMaterial({ color: 0x8fd0c2 }));
    mat.position.y = -0.1;
    group.add(floor, mat);
    return group;
  },
};

export default playroom;
