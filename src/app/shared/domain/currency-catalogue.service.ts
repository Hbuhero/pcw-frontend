import {inject, Injectable} from '@angular/core';
import {Currency} from './interfaces';
import {ApiService} from '../../services/api.service';
import {CURRENCY_PAGE} from '../../store/entities/registers/registers.graphql';

@Injectable({providedIn: 'root'})
export class CurrencyCatalogueService {
  private readonly api = inject(ApiService);

  /** Include retired currencies so existing equipment prices remain identifiable. */
  async list(): Promise<Currency[]> {
    const currencies = new Map<string, Currency>();
    let page = 1;

    while (true) {
      const result = await this.api.page<Currency>(
        CURRENCY_PAGE, {page, size: 100, sortBy: 'code', sortDirection: 'ASC'}, {filtering: {includeInactive: true}},
      );
      result.items.forEach(currency => currencies.set(currency.uid, currency));
      if (!result.items.length || page * 100 >= result.total) return [...currencies.values()];
      page += 1;
    }
  }
}
