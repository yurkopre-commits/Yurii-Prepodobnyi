import { PointCloudData } from '../App';

export function exportToPLY(data: PointCloudData): Blob {
  const { points, colors, count } = data;
  
  let header = `ply
format ascii 1.0
element vertex ${count}
property float x
property float y
property float z
`;

  if (colors) {
    header += `property uchar red
property uchar green
property uchar blue
`;
  }

  header += 'end_header\n';

  let body = '';
  for (let i = 0; i < count; i++) {
    const x = points[i * 3];
    const y = points[i * 3 + 1];
    const z = points[i * 3 + 2];
    
    let line = `${x.toFixed(4)} ${y.toFixed(4)} ${z.toFixed(4)}`;
    
    if (colors) {
      const r = Math.round(colors[i * 3] * 255);
      const g = Math.round(colors[i * 3 + 1] * 255);
      const b = Math.round(colors[i * 3 + 2] * 255);
      line += ` ${r} ${g} ${b}`;
    }
    
    body += line + '\n';
  }

  return new Blob([header + body], { type: 'text/plain' });
}
