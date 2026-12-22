// The small world map: where land is, and one point per country. Natural Earth (public domain, naturalearthdata.com) by
// way of FounderData (THIRD_PARTY_NOTICES.md), with land thinned out to one dot every 2.5 degrees.

export const STEP = 2.5;
/** The top edge of the first row of dots; rows go south from here. */
export const TOP = 80;
/** One row per 2.5 degrees, west to east from 180W, four dots to a hex digit; the sea after the last land is left off. */
const LAND =
  "000000013fcfffff0007c00000028.000000e89f0fffff000000000007f801.000003c0bf007fff00000006007ffe2." +
  "0060037c6ff03ffe000000041ffffffffe.83fffffefa7c1ffc0003fe07ffffffffffff.f7fffffffe3e1fc0c007ffffffffffffffff." +
  "03fffffff61c1f01801f7fffffffffffffff.03ffffffe0700e00003e7ffffffffffffef8.00e07fffe07e0000003e3fffffffffff808." +
  "00003ffff87f0000021cfffffffffffe038.00000ffffeff80000f1fffffffffffff03.000007ffffffc00003ffffffffffffffc." +
  "000003fffffce00001ffffffffffffff.000003fffffe000001fffff7fffffffe.000003fffff0000007ebe0effffffffcc." +
  "000003ffffe000000f86fff7fffffff08.000001ffffc000000f00bff7ffffff208.000001ffffc0000006f017ffffffff33." +
  "000000ffff80000007f803ffffffff0c.0000007fff0000000ffeffffffffff8.0000003fc10000001fffffffffffff8." +
  "0000000f810000003ffffff3ffffff.00000007800000003ffffdfe1ffffe8.0000000388c000007ffffeff0fe7f8." +
  "00000003d81000007ffffefe07c7e.00000000fc0000007fffff780783e08.000000000e0000007fffffe00301f." +
  "00000000063800003fffffd003017.0000000001ff00001ffffff00081006.00000000007fc0000ffffff0008082." +
  "00000000007ff000000fffe00003c6.0000000000fff000000fffc000018e.0000000000fffc00000fff800000ce84." +
  "0000000000ffff80000fff0000006487c.0000000000ffffc00007ff0000002001e.0000000000ffffc00007ff0000000000b." +
  "00000000007fff800007ff.00000000007fff800007ff100000000e4.00000000003fff800007ff300000007ec." +
  "00000000000fff000007fe30000000ffe.00000000000fff000007fc60000003fff.00000000000ffc000003fc60000007fff8." +
  "00000000000ff8000003f800000007fff8.00000000001ff0000003f800000003fffc.00000000001ff0000001f000000003fff8." +
  "00000000001fe0000001e000000003c3f8.00000000001f80000000000000000000f.00000000001f800000000000000000002002." +
  "00000000003e000000000000000000002004.00000000003c000000000000000000000018.00000000003800000000000000000000001." +
  "000000000038.000000000038.000000000018.";

/** Two letters, latitude, comma, longitude. */
const POINTS =
  "AD42.5,1.5 AE23.5,54.5 AF34.2,66.5 AG17.4,-61.8 AI18.2,-63 AL40.7,20.1 AM40.5,44.8 AO-12.2,18 AQ-79.8,35.9 " +
  "AR-33.5,-64.2 AS-14.3,-170.7 AT47.5,14.1 AU-24.1,134 AW12.5,-70 AX60.2,19.9 AZ40.4,47.2 BA44.1,18.1 BB13.2,-59.6 " +
  "BD24.2,89.7 BE50.8,4.8 BF12.7,-1.4 BG42.5,25.2 BH26.1,50.6 BI-3.3,29.9 BJ10.3,2.4 BL17.9,-62.8 BM32.3,-64.8 " +
  "BN4.4,114.6 BO-16.7,-64.6 BQ12.2,-68.3 BR-12.1,-49.6 BS26.4,-77.1 BT27.5,90 BV-54.4,3.4 BW-22.1,24.2 BY53.8,28.4 " +
  "BZ17.2,-88.7 CA60.3,-101.9 CC-12.2,96.8 CD-1.9,23.5 CF7,20.9 CG0.1,15.9 CH46.7,7.5 CI7.5,-5.6 CK-21.2,-159.8 " +
  "CL-38.2,-72.3 CM4.6,12.5 CN32.5,106.3 CO3.4,-73.2 CR10.1,-84.1 CU21.3,-78 CV15.1,-23.6 CW12.1,-68.9 CX-10.5,105.6 " +
  "CY34.9,33.1 CZ49.9,15.4 DE51,9.7 DJ12,42.5 DK56,9 DM15.5,-61.3 DO19.1,-70.7 DZ27.4,2.8 EC-1.3,-78.2 EE58.7,25.9 " +
  "EG26.2,29.4 EH24,-12.6 ER15.8,38.3 ES40.1,-3.5 ET8,39.1 FI63.3,27.3 FJ-17.8,178 FK-51.6,-58.7 FM6.9,158.2 " +
  "FO62.2,-7.1 FR46.7,2.6 GA-0.4,11.8 GB54.4,-2.1 GD12.1,-61.7 GE41.9,43.7 GF4,-53 GG49.5,-2.6 GH7.7,-1 GI36.1,-5.3 " +
  "GL74.3,-39.3 GM13.6,-15 GN10.6,-10 GP16.2,-61.6 GQ2.3,9 GR39.5,21.7 GS-55.7,-31.1 GT15,-90.5 GU13.4,144.7 " +
  "GW12.2,-14.5 GY5.1,-58.9 HK22.4,114.1 HM-53.1,73.5 HN14.8,-86.9 HR45.8,16.4 HT19.3,-72.2 HU47.1,19.4 ID-1,101.9 " +
  "IE53.1,-7.8 IL30.9,34.8 IM54.2,-4.5 IN22.7,79.4 IO-6.2,71.3 IQ33.1,43.3 IR32.2,54.9 IS64.8,-18.7 IT44.7,11.1 " +
  "JE49.2,-2.1 JM18.1,-77.3 JO30.8,36.4 JP36.1,138.4 KE0.5,37.9 KG41.7,74.5 KH12.6,104.5 KI1.8,-157.4 KM-11.7,43.3 " +
  "KN17.3,-62.8 KP39.9,126.4 KR36.4,128.1 KW29.4,47.3 KY19.3,-81.2 KZ49.1,68.7 LA19.4,102.5 LB34.1,36 LC13.9,-61 " +
  "LI47.1,9.6 LK7.6,80.7 LR6.4,-9.5 LS-29.5,28.2 LT55.1,24.1 LU49.7,6.1 LV57.1,25.5 LY26.6,18 MA31.7,-7.2 MC43.7,7.4 " +
  "MD47.4,28.5 ME42.8,19.1 MF18.1,-63 MG-18.6,46.7 MH7.1,171.2 MK41.6,21.6 ML18.7,-2 MM21.6,95.8 MN46,104.2 " +
  "MO22.1,113.6 MP15.2,145.7 MQ14.6,-61 MR19.6,-9.7 MS16.7,-62.2 MT35.9,14.4 MU-20.3,57.6 MV4.2,73.5 MW-13.4,33.6 " +
  "MX23.9,-102.3 MY2.5,113.8 MZ-13.9,37.8 NA-20.6,17.1 NC-21.1,165.1 NE17.4,9.5 NF-29,168 NG9.4,7.5 NI12.7,-85.1 " +
  "NL52.4,5.6 NO61.4,9.7 NP28.3,83.6 NR-0.5,166.9 NU-19,-169.9 NZ-39.8,172.8 OM22.1,57.3 PA8.7,-80.4 PE-13,-72.9 " +
  "PF-17.6,-149.5 PG-5.7,143.9 PH11.2,122.5 PK29.3,68.5 PL52,19.5 PM47,-56.3 PN-24.4,-128.3 PR18.2,-66.5 PS32,35.3 " +
  "PT39.6,-8.3 PW7.5,134.6 PY-21.7,-60.1 QA25.2,51.1 RE-21.1,55.5 RO45.7,25 RS44.2,20.8 RU58.2,44.7 RW-1.9,30.1 " +
  "SA23.8,44.7 SB-8,159.2 SC-4.7,55.5 SD16.3,29.3 SE65.9,19 SG1.4,103.8 SH-16,-5.7 SI46.1,14.9 SJ78.2,15.6 SK48.7,19 " +
  "SL8.6,-11.8 SM43.9,12.4 SN15.1,-14.8 SO3.6,45.2 SR4.1,-55.9 SS7.2,30.4 ST1,7 SV13.7,-88.9 SX18,-63.1 SY35,38.3 " +
  "SZ-26.5,31.5 TC21.8,-71.8 TD15.1,18.6 TF-49.3,69.1 TG8.8,1.1 TH15.5,101.1 TJ38.2,72.6 TK-9.2,-171.8 TL-8.8,125.9 " +
  "TM39.9,58.7 TN33.7,9 TO-21.2,-175.2 TR39.3,34.5 TT11,-60.9 TV-8.5,179.2 TW23.7,121 TZ-6.1,35 UA49.7,32.1 UG2,32.9 " +
  "UM19.3,166.6 US39.5,-97.5 UY-33,-56 UZ41.7,64 VA41.9,12.5 VC13.1,-61.3 VE7.2,-64.6 VG18.4,-64.6 VI17.7,-64.8 " +
  "VN21.7,105.4 VU-15.4,166.9 WF-14.3,-178.1 WS-13.6,-172.4 XK42.6,20.9 YE15.3,45.9 YT-12.8,45.2 ZA-29.7,23.7 " +
  "ZM-14.7,26.4 ZW-18.9,29.9";

export const ROWS = LAND.split(".").length;

/** Every dot of land as column and row. */
export function landDots(): [col: number, row: number][] {
  const dots: [number, number][] = [];
  LAND.split(".").forEach((line, row) =>
    [...line].forEach((hex, i) => {
      const four = parseInt(hex, 16);
      for (let b = 0; b < 4; b++) if (four & (8 >> b)) dots.push([i * 4 + b, row]);
    }),
  );
  return dots;
}

let points: Map<string, [lat: number, lon: number]> | null = null;

/** Where a country's bubble goes, or null for a code the map doesn't have. */
export function countryPoint(code: string): [lat: number, lon: number] | null {
  points ??= new Map(POINTS.split(" ").map((p) => [p.slice(0, 2), p.slice(2).split(",").map(Number) as [number, number]]));
  return points.get(code) ?? null;
}
