// Nepali Patro calendar logic. BS month-length data (2000-2090 BS) from
// nepali-date-converter (MIT licence) table: each char = days in month - 28,
// months Baisakh..Chaitra, years 2000..2090. Anchor: 1 Baisakh 2000 BS = 14 Apr 1943 AD.
export const BS_TABLE="243432221213334333212122334432212122343432221123243432221213334333212122334432212122343432221123333433122113334333212122334432212122343432221123333433122122334333212122334432212122343432221123333433122122334333212122343432212122343432221213333433212122334333212122343432221122343432221213333433212122334333212122343432221123243432221213334333212122334342212122343432221123243432221213334333212122334432212122343432221123243433122113334333212122334432212122343432221123333433122122334333212122334432212122343432221123333433122122334333212122343432212122343432221123333433212122334333212122343432221122343432221213333433212122334333212122343432221122343432221213334333212122334342212122343432221123243432221213334333212122334432212122343432221123243433121213334333212122334432212122343432221123333433122113334333212122334432212122343432221123333433122122334333212122343432212122343432221123333433212122334333212122343432221122343432221213333433212122334333212122343432221122343432221213334333212122334333212122334332221222343423221222243432221222334333221222234423221222243432221222243432221222";
export const BS_START=2000, BS_END=2090;
export const BS_MONTHS=["Baisakh","Jestha","Ashar","Shrawan","Bhadra","Ashoj","Kartik","Mangsir","Poush","Magh","Falgun","Chaitra"];
export const BS_MONTHS_NE=["बैशाख","जेठ","असार","साउन","भदौ","असोज","कात्तिक","मङ्सिर","पुस","माघ","फागुन","चैत"];
export const AD_MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
export const WEEKDAYS=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
export const WEEKDAYS_NE=["आइतबार","सोमबार","मङ्गलबार","बुधबार","बिहीबार","शुक्रबार","शनिबार"];
const DAY=86400000;
export const ANCHOR_EPOCH=Math.floor(Date.UTC(1943,3,14)/DAY); // 1 Baisakh 2000
export function monthDays(y,m){ // m 1-12
  if(y<BS_START||y>BS_END||m<1||m>12) throw new RangeError(`BS date out of supported range (${BS_START}-${BS_END} BS)`);
  return 28+Number(BS_TABLE[(y-BS_START)*12+(m-1)]);
}
export function yearDays(y){let t=0;for(let m=1;m<=12;m++)t+=monthDays(y,m);return t;}
// cumulative epoch offset of 1 Baisakh of each year
const YEAR_OFFSET=[];{let acc=0;for(let y=BS_START;y<=BS_END;y++){YEAR_OFFSET.push(acc);acc+=yearDays(y);}YEAR_OFFSET.push(acc);}
export const TOTAL_DAYS=YEAR_OFFSET[YEAR_OFFSET.length-1];
export function bsToEpoch(y,m,d){
  const md=monthDays(y,m);
  if(!Number.isInteger(d)||d<1||d>md) throw new RangeError(`${BS_MONTHS[m-1]} ${y} has ${md} days — day ${d} is not valid.`);
  let off=YEAR_OFFSET[y-BS_START]+d-1;
  for(let i=1;i<m;i++)off+=monthDays(y,i);
  return ANCHOR_EPOCH+off;
}
export function epochToBs(epoch){
  let off=epoch-ANCHOR_EPOCH;
  if(off<0||off>=TOTAL_DAYS) throw new RangeError(`Date out of supported range (${BS_START}-${BS_END} BS, 14 Apr 1943 to ${fmtAd(epochToAd(ANCHOR_EPOCH+TOTAL_DAYS-1))}).`);
  let y=BS_START; while(off>=YEAR_OFFSET[y-BS_START+1])y++;
  off-=YEAR_OFFSET[y-BS_START];
  let m=1; while(off>=monthDays(y,m)){off-=monthDays(y,m);m++;}
  return {y,m,d:off+1};
}
export function epochToAd(epoch){const t=new Date(epoch*DAY);return {y:t.getUTCFullYear(),m:t.getUTCMonth()+1,d:t.getUTCDate()};}
export function adToEpoch(y,m,d){
  const e=Math.floor(Date.UTC(y,m-1,d)/DAY);const back=epochToAd(e);
  if(back.y!==y||back.m!==m||back.d!==d) throw new RangeError("That is not a real AD date.");
  return e;
}
export function adToBs(y,m,d){return epochToBs(adToEpoch(y,m,d));}
export function bsToAd(y,m,d){return epochToAd(bsToEpoch(y,m,d));}
export function weekdayOfEpoch(epoch){return ((epoch+4)%7+7)%7;} // 0=Sunday; epoch day 0 was Thursday
export function fmtBs(b){return `${b.d} ${BS_MONTHS[b.m-1]} ${b.y} BS`;}
export function fmtAd(a){return `${a.d} ${AD_MONTHS[a.m-1]} ${a.y} AD`;}
export function toNe(n){return String(n).replace(/\d/g,c=>"०१२३४५६७८९"[c]);}
export function fmtBsNe(b){return `${toNe(b.d)} ${BS_MONTHS_NE[b.m-1]} ${toNe(b.y)}`;}
export function ageFromEpochs(birthEpoch,todayEpoch){
  if(birthEpoch>todayEpoch) throw new RangeError("Birth date is in the future.");
  const b=epochToAd(birthEpoch),t=epochToAd(todayEpoch);
  let years=t.y-b.y,months=t.m-b.m,days=t.d-b.d;
  if(days<0){months--;const prev=new Date(Date.UTC(t.y,t.m-1,0));days+=prev.getUTCDate();}
  if(months<0){years--;months+=12;}
  // next birthday (AD anniversary; 29 Feb -> 28 Feb in non-leap years)
  const anniv=(yr)=>{let d=b.d;if(b.m===2&&d===29&&!(yr%4===0&&(yr%100!==0||yr%400===0)))d=28;return adToEpoch(yr,b.m,d);};
  let next=anniv(t.y); if(next<todayEpoch)next=anniv(t.y+1);
  return {years,months,days,totalDays:todayEpoch-birthEpoch,nextBirthdayEpoch:next,daysToNext:next-todayEpoch,turning:epochToAd(next).y-b.y};
}
// Fixed-date observances only. Lunar festivals (Dashain, Tihar, Teej...) are NOT listed.
export const FIXED_BS=[
 {m:1,d:1,en:"Nepali New Year",ne:"नयाँ वर्ष"},
 {m:2,d:15,en:"Republic Day (Ganatantra Diwas)",ne:"गणतन्त्र दिवस"},
 {m:4,d:15,en:"National Paddy Day (Ropain Diwas)",ne:"राष्ट्रिय धान दिवस"},
 {m:5,d:29,en:"Children's Day",ne:"बाल दिवस"},
 {m:6,d:3,en:"Constitution Day (National Day)",ne:"संविधान दिवस"},
 {m:10,d:1,en:"Maghe Sankranti / Maghi",ne:"माघे सङ्क्रान्ति"},
 {m:10,d:16,en:"Martyrs' Day (Shahid Diwas)",ne:"शहिद दिवस"},
 {m:11,d:7,en:"National Democracy Day",ne:"प्रजातन्त्र दिवस"},
];
export const FIXED_AD=[
 {m:1,d:1,en:"New Year's Day (AD)",ne:"अङ्ग्रेजी नयाँ वर्ष"},
 {m:12,d:25,en:"Christmas Day",ne:"क्रिसमस"},
];
export function fixedDatesForBsYear(bsYear){
  const out=[];
  for(const f of FIXED_BS){const e=bsToEpoch(bsYear,f.m,f.d);out.push({...f,kind:"BS",epoch:e,bs:{y:bsYear,m:f.m,d:f.d},ad:epochToAd(e)});}
  // AD fixed dates that fall inside this BS year
  const startE=bsToEpoch(bsYear,1,1),endE=startE+yearDays(bsYear)-1;
  for(const yr of [epochToAd(startE).y,epochToAd(endE).y])for(const f of FIXED_AD){
    const e=adToEpoch(yr,f.m,f.d);
    if(e>=startE&&e<=endE)out.push({...f,kind:"AD",epoch:e,ad:{y:yr,m:f.m,d:f.d},bs:epochToBs(e)});
  }
  return out.sort((a,b)=>a.epoch-b.epoch);
}
