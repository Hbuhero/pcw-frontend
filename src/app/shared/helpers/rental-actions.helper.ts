import {RentalAction, RentalPreview} from '../../store/entities/rental/rental.model';
import {hireChain} from './hire-chain.helper';

export interface RentalActionItem {
  action: RentalAction;
  label: string;
  tone?: 'danger';
}

/** A machine works one of the rental's items today or later, so its hire can be cut short. */
export function canReleaseMachine(rental: RentalPreview, today: string): boolean {
  return rental.items.some((item) => hireChain(item, today).some((link) => !link.endDate || link.endDate >= today));
}

/** An item has no machine on hire from today, because its machine was released. */
export function canReturnMachine(rental: RentalPreview, today: string): boolean {
  return rental.items.some((item) => !(item.hirePeriods || []).some((row) => !row.endDate || row.endDate >= today));
}

/** The actions an active rental allows now, in display order. Permission is the caller's check. */
export function rentalActionItems(rental: RentalPreview | null | undefined, today: string): RentalActionItem[] {
  if (!rental || rental.status !== 'ACTIVE') return [];
  return [
    {action: 'EXTEND', label: rental.endDate ? 'Change planned end date' : 'Set planned end date'},
    ...(canReleaseMachine(rental, today) ? [{action: 'RELEASE' as const, label: 'Release a machine'}] : []),
    ...(canReturnMachine(rental, today) ? [{action: 'RETURN' as const, label: 'Return a machine'}] : []),
    {action: 'END', label: 'End rental'},
    {action: 'CANCEL', label: 'Cancel rental', tone: 'danger'},
  ];
}
