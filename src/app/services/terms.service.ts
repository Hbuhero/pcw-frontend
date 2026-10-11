
import { Injectable } from '@angular/core';
import { GraphqlService } from './graphql.service'; // adjust path
import { NotificationService } from './notification.service';
import { gql } from 'graphql-tag';

const GET_ALL_TERMS_CONDITION = gql`
  query GetAllGetSubscriptionModuleTermsAndConditions($filtering: TermConditionFilteringInputObject!) {
    getAllGetSubscriptionModuleTermsAndConditions(filtering: $filtering) {
      id
      module
      content
      updatedAt
    }
  }
`;

interface TermsCondition {
  id: string;
  module: string;
  content: string;
  updatedAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class TermsService {
  constructor(
    private apollo: GraphqlService,
    private notificationService: NotificationService
  ) {}

  async fetchTermsForModule(moduleKey: string): Promise<TermsCondition | null> {
    try {
      const response = await this.apollo.query({
      query: GET_ALL_TERMS_CONDITION,
      variables: {
        filtering: { module: moduleKey }
      }
    });


      const data = (response.data as any)?.getAllGetSubscriptionModuleTermsAndConditions
;
      if (data) {
        return data;
      } else {
        throw new Error('Terms not found');
      }
    } catch (err: any) {
      this.notificationService.errorMessage(err.message || 'Could not load terms.');
      return null;
    }
  }
}
