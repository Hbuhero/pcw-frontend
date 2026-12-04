import {Currency} from '../../store/entities/currency/currency.model';
import {Equipment} from '../../store/entities/equipment/equipment.model';
// Fictional fixtures imported only by the development-only lazy preview.
const audit={createdAt:'2026-10-01T08:00:00Z',updatedAt:'2026-10-01T08:00:00Z',createdByName:null,updatedByName:null,archivedAt:null};
export const PREVIEW_CURRENCIES:Currency[]=[
  {...audit,uid:'demo-currency-tzs',code:'TZS',name:'Tanzanian shilling',symbol:'TSh',decimalPlaces:2,active:true},
  {...audit,uid:'demo-currency-usd',code:'USD',name:'US dollar',symbol:'$',decimalPlaces:2,active:true},
];
export const PREVIEW_EQUIPMENT:Equipment[]=[
  {...audit,uid:'demo-equipment-01',code:'EXC-014',name:'Tracked excavator · 20 tonne',description:'Fictional preview record',dailyRate:'650000.00',currency:'TZS'},
  {...audit,uid:'demo-equipment-02',code:'GRD-006',name:'Motor grader with an intentionally long equipment description for responsive testing',description:'Fictional preview record',dailyRate:'480000.00',currency:'TZS'},
  {...audit,uid:'demo-equipment-03',code:'ROL-009',name:'Single-drum vibratory roller',description:'Fictional preview record',dailyRate:'320000.00',currency:'TZS'},
  {...audit,uid:'demo-equipment-04',code:'BHL-012',name:'Backhoe loader',description:'Fictional preview record',dailyRate:'280000.00',currency:'TZS'},
];
