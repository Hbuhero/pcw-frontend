import {inject, Injectable} from '@angular/core';
import {Currency} from '../interfaces';
import {PcwApiService} from './pcw-api.service';
import {REGISTER_DEFINITIONS} from './registers';

@Injectable({providedIn: 'root'})
export class CurrencyCatalogueService {
  private readonly api = inject(PcwApiService);

  /** Include retired currencies so existing equipment prices remain identifiable. */
  async list(): Promise<Currency[]> {
    const definition = REGISTER_DEFINITIONS.currencies;
    const currencies = new Map<string, Currency>();
    let page = 1;

    while (true) {
      const result = await this.api.page<Currency>(
        definition.pageField,
        definition.filterType,
        definition.selection,
        {page, size: 100, filtering: {includeInactive: true}, sortBy: 'code', sortDirection: 'ASC'},
      );
      result.items.forEach(currency => currencies.set(currency.uid, currency));
      if (!result.items.length || page * 100 >= result.total) return [...currencies.values()];
      page += 1;
    }
  }
}
