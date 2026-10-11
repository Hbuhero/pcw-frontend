import {Injectable} from '@angular/core';
import {TranslateLoader} from '@ngx-translate/core';
import {Observable} from 'rxjs';
import {Apollo} from "apollo-angular";
import {GET_ALL_LANGUAGE_TRANSLATION} from "../store/entities/system-configurations/translation/translation.graphql";
import {Translation} from "../store/entities/system-configurations/translation/translation.model";

@Injectable({
  providedIn: 'root'
})
export class CustomTranslateLoader implements TranslateLoader {


  constructor(
    private apollo: Apollo,
  ) {
  }

  getTranslation(lang: string) {
    let language = localStorage.getItem('lang');
    return new Observable<any>((observer) => {
      this.apollo.query({
        query: GET_ALL_LANGUAGE_TRANSLATION,
        variables: {
          filtering: {
            language: language != 'undefined' ? language?.toString() : '686616726534849121',
            isActive: true
          }
        }
      }).toPromise()
        .then((response: any) => {
          let result: any = Object.values(response)[0];
          result = Object.values(result)[0];
          if (result?.response?.status) {
            const translationObj = {};
            result?.data.forEach((translation: Translation) => {
              translationObj[translation?.keyword] = translation?.translationText;
            });
            observer.next(translationObj);
          } else {
            observer.next({});
          }
          observer.complete();
        })
        .catch((error: any) => {
          observer.error(error);
          observer.complete();
        });
    });
  }
}
