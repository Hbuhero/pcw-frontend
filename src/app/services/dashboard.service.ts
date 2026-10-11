import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { map, Observable } from 'rxjs';
import { BaseResponse } from '../common/interfaces/global-interfaces';
import { NotificationService } from './notification.service';

@Injectable({
  providedIn: 'root'
})
export class DashboardService {

  constructor(
    private apollo: Apollo,
    private notification: NotificationService,
  ) { }

  getDashData (query: any, variables: any = null): Observable<any> {
    return this.apollo.query({
      query,
      fetchPolicy: 'network-only',
      variables,
    }).pipe(
      map(({ data }: any) => {
        const result: BaseResponse<any> = Object.values(data)?.[0];
        if (result?.response?.status) {
          return result?.data;
        } else {
          this.notification.errorMessage(result?.response?.message);
          return null;
        }
      })
    )
  }

}
