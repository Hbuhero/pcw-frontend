import {Injectable, signal} from '@angular/core';
import {NavModule} from '../shared/ui/navigation/navigation.components';
export type PcwRole = 'DATA_ENTRY' | 'SUPER_ADMIN';
export const PCW_NAVIGATION:NavModule[] = [
  {key:'dashboard',label:'Dashboard',icon:'grid'},
  {key:'workspace',label:'Workspace',icon:'home',children:[
    {key:'rentals',label:'Rentals',icon:'file'},
    {key:'work-logs',label:'Work Log',icon:'calendar'},
    {key:'breakdowns',label:'Breakdowns',icon:'alert'},
    {key:'maintenance',label:'Maintenance',icon:'settings'}]},
  {key:'management',label:'Management',icon:'list',children:[
    {key:'invoices',label:'Invoices',icon:'wallet'},
    {key:'customers',label:'Customer',icon:'users'},
    {key:'equipment',label:'Equipments',icon:'cpu'},
    {key:'operators',label:'Operators',icon:'user'}]},
  {key:'administration',label:'Administration',icon:'shield',children:[
    {key:'users',label:'Users',icon:'users',route:'admin/users'},
    {key:'roles',label:'Roles and permissions',icon:'key',route:'admin/roles'},
    {key:'workflows',label:'Workflows',icon:'chart',route:'admin/workflows'},
    {key:'audit',label:'Audit',icon:'list',route:'admin/audit'},
    {key:'system-settings',label:'System configuration',icon:'settings',route:'admin/system-configuration'}]},
];
/** Local navigation only; no transport or permission fetching. */
@Injectable({providedIn:'root'})
export class PcwNavigationService {
  readonly modules=signal<NavModule[]>(PCW_NAVIGATION);
  readonly previewRole=signal<PcwRole>('DATA_ENTRY');
  setModules(modules:NavModule[]):void { this.modules.set(modules); }
  registerModule(module:NavModule):void {
    this.modules.update(current=>[...current.filter(item=>item.key!==module.key),module]);
  }
}
