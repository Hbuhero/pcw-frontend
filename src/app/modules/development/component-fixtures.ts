import {Currency,Equipment} from '../../shared/domain/interfaces';
import {SelectOption} from '../../shared/ui/forms/forms.components';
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
export const PREVIEW_CUSTOMERS:SelectOption<string>[]=[{value:'demo-customer-01',label:'Example Civil Contractors'},{value:'demo-customer-02',label:'Example Infrastructure Limited'}];
export const PREVIEW_OPERATORS:SelectOption<string>[]=[{value:'demo-operator-01',label:'Example Operator One'},{value:'demo-operator-02',label:'Example Operator Two'}];
