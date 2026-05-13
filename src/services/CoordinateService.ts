import proj4 from 'proj4';

/**
 * Визначення проекцій для систем координат, що використовуються в Україні.
 * USK-2000 (Державна геодезична система координат 2000 року).
 */
export const PROJECTIONS = {
  // WGS 84 - Всесвітня геодезична система
  WGS84: 'EPSG:4326',
  
  // УСК-2000 / Gauses-Kruger zone 4 (Центральний меридіан 21°)
  USK2000_ZONE4: '+proj=tmerc +lat_0=0 +lon_0=21 +k=1 +x_0=4500000 +y_0=0 +ellps=krass +towgs84=24,-121,-76,0,0,0,0 +units=m +no_defs', // EPSG:5562
  
  // УСК-2000 / Gauses-Kruger zone 5 (Центральний меридіан 27°)
  USK2000_ZONE5: '+proj=tmerc +lat_0=0 +lon_0=27 +k=1 +x_0=5500000 +y_0=0 +ellps=krass +towgs84=24,-121,-76,0,0,0,0 +units=m +no_defs', // EPSG:5563
  
  // УСК-2000 / Gauses-Kruger zone 6 (Центральний меридіан 33°)
  USK2000_ZONE6: '+proj=tmerc +lat_0=0 +lon_0=33 +k=1 +x_0=6500000 +y_0=0 +ellps=krass +towgs84=24,-121,-76,0,0,0,0 +units=m +no_defs', // EPSG:5564
  
  // УСК-2000 / Gauses-Kruger zone 7 (Центральний меридіан 39°)
  USK2000_ZONE7: '+proj=tmerc +lat_0=0 +lon_0=39 +k=1 +x_0=7500000 +y_0=0 +ellps=krass +towgs84=24,-121,-76,0,0,0,0 +units=m +no_defs', // EPSG:5565
};

// Реєстрація проекцій в proj4
proj4.defs('EPSG:5562', PROJECTIONS.USK2000_ZONE4);
proj4.defs('EPSG:5563', PROJECTIONS.USK2000_ZONE5);
proj4.defs('EPSG:5564', PROJECTIONS.USK2000_ZONE6);
proj4.defs('EPSG:5565', PROJECTIONS.USK2000_ZONE7);

/**
 * Середній офсет геоїда для України для перерахунку висоти (Z).
 * WGS84 Ellipsoidal Height -> Baltic Vertical System.
 * H_baltic ≈ H_wgs84 - GEOID_OFFSET
 */
export const UKRAINE_GEOID_OFFSET = 28.0;

export interface CoordinateResult {
  x: number;
  y: number;
  z: number;
  warning?: string;
}

/**
 * Перетворення координат між різними системами.
 * 
 * @param fromSystem Вихідна система (напр. 'EPSG:4326')
 * @param toSystem Цільова система (напр. 'EPSG:5563')
 * @param coords Масив [x, y, z] (широта/довгота для WGS84: [longitude, latitude, altitude])
 * @param geoidOffset Офсет для висоти (за замовчуванням 28м для України)
 */
export function transformCoordinates(
  fromSystem: string,
  toSystem: string,
  coords: [number, number, number],
  geoidOffset: number = UKRAINE_GEOID_OFFSET
): CoordinateResult {
  const [x, y, z] = coords;

  // Валідація зон УСК-2000 відносно довготи (якщо вхідна система WGS84)
  let warning = undefined;
  if (fromSystem === 'EPSG:4326') {
    const lon = x;
    const expectedZone = Math.floor(lon / 6) + 1;
    
    const targetZoneMap: { [key: string]: number } = {
      'EPSG:5562': 4,
      'EPSG:5563': 5,
      'EPSG:5564': 6,
      'EPSG:5565': 7,
    };

    const selectedZone = targetZoneMap[toSystem];
    if (selectedZone && selectedZone !== expectedZone) {
      warning = `Попередження: Довгота ${lon}° зазвичай відноситься до зони ${expectedZone}, але обрано EPSG:${toSystem} (Зона ${selectedZone}).`;
    }
  }

  // Виконання проекції за допомогою proj4
  // Примітка: proj4 очікує [longitude, latitude] для WGS84
  const transformedXY = proj4(fromSystem, toSystem, [x, y]);

  // Перерахунок висоти (Z)
  // Якщо переходимо з WGS84 в іншу систему, вважаємо що Z - це еліпсоїдальна висота
  // і перераховуємо її в Балтійську систему
  let transformedZ = z;
  if (fromSystem === 'EPSG:4326' && toSystem !== 'EPSG:4326') {
    transformedZ = z - geoidOffset;
  } else if (fromSystem !== 'EPSG:4326' && toSystem === 'EPSG:4326') {
    transformedZ = z + geoidOffset;
  }

  return {
    x: transformedXY[0],
    y: transformedXY[1],
    z: transformedZ,
    warning
  };
}
