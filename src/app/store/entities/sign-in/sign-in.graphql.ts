import gql from 'graphql-tag';
import {basePageableGraphqlField} from '../../base.graphql';

export const LOGIN_HISTORY_PAGE = gql`query LoginHistoryPage($searchDto: SearchDataDto!, $filtering: LoginHistoryFilterInput) {
  getLoginHistoryPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { id loggedInAt ipAddress browser os device provider isNewDevice userUid userName userEmail label }
    page { ${basePageableGraphqlField} }
  }
}`;

export const AUTH_EVENTS_PAGE = gql`query AuthEventsPage($searchDto: SearchDataDto!, $filtering: AuthenticationEventFilterInput) {
  getAuthenticationEventsPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { uid email eventType status ipAddress userAgent errorMessage metadata requestId createdAt userUid userName }
    page { ${basePageableGraphqlField} }
  }
}`;
