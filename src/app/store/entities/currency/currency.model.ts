import {Observable} from 'rxjs';
import {map, shareReplay} from 'rxjs/operators';
import {initializedPageableParameter, SearchFieldsDtoInput, SearchOperationType} from '../../../shared/interfaces/global-interfaces';
import {Option} from '../../../shared/components/dynamic-forms-components/field.interface';
import {GraphqlService} from '../../../services/graphql.service';
import {BaseEntityResponse} from '../../base.entity';
import {CURRENCY_PAGE} from './currency.graphql';

export interface Currency extends BaseEntityResponse {
  code?: string;
  name?: string;
  symbol?: string;
  decimalPlaces?: number;
}

export interface CurrencyInput {
  uid?: string;
  code?: string;
  name?: string;
  symbol?: string;
  decimalPlaces?: number;
  active?: boolean;
}

/** Keys of the backend `CurrencyFilterInput` (getCurrencyPageable). */
export interface CurrencyFilterInput {
  uid?: string;
  search?: string;
  includeInactive?: boolean;
}

export const CurrencySearch: SearchFieldsDtoInput[] = [
  {fieldName: 'code', searchType: SearchOperationType.Like},
  {fieldName: 'name', searchType: SearchOperationType.Like},
];

export const CurrencyMapFunc = (data: Currency) => ({
  ...data,
  id: data?.id ?? data?.uid,
  modSymbol: data?.symbol || '—',
  modStatus: data?.active === false ? 'Inactive' : 'Active',
});

export function toCurrencyInput(currency: Currency, changes: CurrencyInput = {}): CurrencyInput {
  const trim = (text?: string) => text?.trim() ?? '';
  return {
    uid: currency?.uid,
    code: trim(currency?.code).toUpperCase(),
    name: trim(currency?.name),
    symbol: trim(currency?.symbol),
    decimalPlaces: Number(currency?.decimalPlaces ?? 0),
    ...changes,
  };
}

/**
 * Every currency for a picker, retired ones included so existing prices stay identifiable.
 * There is no unpaged currency query, so one large page is read, as NCC's `fetchRoles` does.
 */
export function fetchCurrencies(graphql: GraphqlService): Observable<Currency[]> {
  return graphql.queryObservable({
    query: CURRENCY_PAGE,
    variables: {
      searchDto: {pageableParam: {...initializedPageableParameter, itemsPerPage: 500, sortBy: 'code', sortDirection: 'ASC'}},
      filtering: {includeInactive: true},
    },
  }).pipe(
    map(({data}: any) => (data?.getCurrencyPageable?.content ?? []) as Currency[]),
    shareReplay(1),
  );
}

/** Active currencies as options; a retired one stays listed (disabled) when it is the current value. */
export function toCurrencyOptions(currencies: Currency[], current?: string | null): Option[] {
  return currencies
    .filter((currency) => currency.active !== false || currency.code === current)
    .map((currency) => ({
      value: currency.code,
      name: `${currency.code} — ${currency.name}${currency.active === false ? ' (inactive)' : ''}`,
      disabled: currency.active === false,
    }));
}
