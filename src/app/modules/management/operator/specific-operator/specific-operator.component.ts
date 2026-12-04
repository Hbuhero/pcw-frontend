import {ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal} from '@angular/core';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {Location} from '@angular/common';
import {ActivatedRoute} from '@angular/router';
import {MatButtonModule} from '@angular/material/button';
import {Store} from '@ngrx/store';
import {Actions} from '@ngrx/effects';
import {AccessService} from '../../../../services/access.service';
import {DialogService} from '../../../../services/dialog.service';
import {AppState} from '../../../../store';
import {isFailure, settled, StoreItemActions} from '../../../../store/entities/store-item/store-item.actions';
import {newRequestRef, StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {selectFilterStoreItem} from '../../../../store/entities/store-item/store-item.selectors';
import {OPERATOR_DETAIL, SAVE_OPERATOR} from '../../../../store/entities/registers/registers.graphql';
import {OperatorAddComponent, OperatorAddData, operatorInput} from '../operator-add/operator-add.component';

type OperatorRow = Record<string, unknown> & {uid: string; name: string};

const FIELDS: Array<{key: string; label: string}> = [
  {key: 'name', label: 'Operator name'}, {key: 'phone', label: 'Phone'},
];

@Component({
  selector: 'specific-operator', standalone: true, imports: [MatButtonModule],
  templateUrl: './specific-operator.component.html', styleUrl: './specific-operator.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpecificOperatorComponent implements OnInit {
  private readonly uid = inject(ActivatedRoute).snapshot.paramMap.get('id') || '';
  private readonly actions$ = inject(Actions);
  private readonly destroyRef = inject(DestroyRef);
  private readonly location = inject(Location);
  private readonly dialog = inject(DialogService);
  private readonly store = inject(Store<AppState>);
  protected readonly access = inject(AccessService);
  /** The record as the store holds it: a save anywhere (the edit dialog, the list) updates this page too. */
  protected readonly row = toSignal(this.store.select(selectFilterStoreItem(StoreItemEntity.operator, {uid: this.uid})), {initialValue: undefined as OperatorRow | undefined});
  protected readonly loading = signal(true); protected readonly error = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly fields = FIELDS;

  ngOnInit(): void { void this.init(); }
  private async init(): Promise<void> {
    await this.access.ensureLoaded();
    if (this.canView()) this.load(); else this.loading.set(false);
  }
  protected canView(): boolean { return this.access.can('can_view_operators'); }
  protected canManage(): boolean { return this.access.can('can_manage_operators'); }
  protected inactive(): boolean { const r = this.row(); return r?.['active'] === false || !!r?.['deactivatedAt']; }

  /** Read the record into the store (upserted, so the list's page is left alone). */
  protected load(): void {
    this.loading.set(true); this.error.set(null);
    const ref = newRequestRef();
    settled(this.actions$, ref).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(outcome => {
      this.loading.set(false);
      if (isFailure(outcome)) this.error.set(outcome.message);
      else if (!this.row()) this.error.set('This record could not be found.');
    });
    this.store.dispatch(StoreItemActions.getStoreItems({
      ref, entity: StoreItemEntity.operator, query: OPERATOR_DETAIL,
      filtering: {uid: this.uid}, isNotFiltering: true, useUpsert: true,
    }));
  }

  protected back(): void { this.location.back(); }

  protected async edit(): Promise<void> {
    const record = this.row(); if (!record || !this.canManage()) return;
    // No reload afterwards: the dialog's save upserts the record, and `row` follows the store.
    await this.dialog.open<boolean, OperatorAddData>({component: OperatorAddComponent, data: {record}, width: '640px'});
  }

  protected async archive(): Promise<void> {
    const record = this.row();
    if (!record || !this.canManage() || this.saving() || this.inactive()) return;
    const approved = await this.dialog.confirmation({title: 'Deactivate operator?',
      message: 'Existing rentals and work history must keep their references. The server will reject an unsafe change.',
      confirmLabel: 'Deactivate'});
    if (!approved) return;
    this.saving.set(true);
    const ref = newRequestRef();
    settled(this.actions$, ref).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.saving.set(false));
    this.store.dispatch(StoreItemActions.createUpdateStoreItem({
      ref, entity: StoreItemEntity.operator, mutation: SAVE_OPERATOR, isInput: true,
      input: operatorInput(record, {uid: record.uid, active: false}),
    }));
  }

  protected display(value: unknown): string { return value === null || value === undefined || value === '' ? '—' : String(value); }
}
