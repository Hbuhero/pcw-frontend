import {LoggingService} from '../../services/logging.service';
import { Type } from '@angular/core';
import { DocumentNode } from '@apollo/client/core';
import { Store } from '@ngrx/store';
import { firstValueFrom } from 'rxjs';
import { skipWhile, take } from 'rxjs/operators';
import { NotificationService } from '../../services/notification.service';
import { StoreItemEntity } from '../../store/entities/store-item/store-item.model';
import { SettingsService } from '../../services/settings.service';
import { StoreItemActions } from '../../store/entities/store-item/store-item.actions';
import { selectStoreItems } from '../../store/entities/store-item/store-item.selectors';

export async function openModalForEntityHelper<T = any>(
    store: Store,
    settingsService: SettingsService,
    notificationService: NotificationService,
    entity: StoreItemEntity,
    query: DocumentNode,
    filter: any,
    component: Type<any>,
    loader: { loading: boolean } = { loading: false }
): Promise<void> {
    loader.loading = true;

    store.dispatch(
        StoreItemActions.getStoreItemsMergeMap({ query, entity, filtering: filter })
    );

    try {
        const data = await firstValueFrom(
            store.select(selectStoreItems(entity)).pipe(
                skipWhile((arr) => !arr?.length),
                take(1)
            )
        );

        settingsService.openDialogModal({ component, data: { data } });
    } catch (err) {
        LoggingService.error(`Failed to load ${entity}`, err);
        notificationService.errorMessage(`Failed to load data—please retry.`);
    } finally {
        loader.loading = false;
    }
}
