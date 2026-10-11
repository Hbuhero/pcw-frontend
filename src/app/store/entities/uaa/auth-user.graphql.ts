import gql from 'graphql-tag';
import {responseField} from '../../base.graphql';
import {userFields} from '../user-management/system-user/user.graphql';


export const userProfileFields = `
        uuid
        id
        isActive
        createdAt
        username
        email
        firstName
        lastName
        emailVerified
        profilePhoto
        phone
        dateOfBirth
        nationality
        nidaNumber
        passportNumber
        residencyType
        ageGroup
        #countyOfResidency {
         # type
          #napaId
          #postcode
          #name
          #uuid
          #id
        #}
        isLocked
        userType
        nidaAttachment
        isStaff
        role {
          id
          uuid
          isActive
          createdAt
          code
          name
          description
          isSystem
          permissions {
            id
            uuid
            isActive
            createdAt
            code
            service
            resource
            action
            description
          }
        }
`;

export const GET_USER_PROFILE_AND_ROLES = gql`
  query me {
    me {
      response {
        ${responseField}
      }
      data {
        ${userProfileFields}
      }
    }
  }
`;

export const GET_RESET_LINK = gql`
  mutation ForgotPasswordMutation($email: String!) {
    forgotPasswordMutation(email: $email) {
      response {
        ${responseField}
      }
    }
  }
`;

export const UPDATE_USER_PROFILE_MUTATION = gql`
  mutation UpdateMyProfile($input: UserInputObject!)  {
    updateMyProfile(input: $input) {
      response {
        ${responseField}
      }
      data {
        ${userProfileFields}
      }
    }
  }
`;

export const RESET_PASSWORD = gql`
  mutation ActivateOrResetPasswordMutation($input: SetOrResetPasswordInputObject) {
    activateOrResetPasswordMutation(input: $input) {
      response {
        ${responseField}
      }
    }
  }
`;

export const CHANGE_PASSWORD_MUTATION = gql`
  mutation ChangePasswordMutation($input: ChangePasswordInputObject!) {
    changePasswordMutation(input: $input) {
      response {
        ${responseField}
      }
    }
  }`;

export const ACTIVATE_OR_DEACTIVATE_SYSTEM_USER = gql`
  mutation ActivateOrDeactivateSystemUserMutation($input: ActivateOrDeactivateInstitutionUserInput!) {
    activateOrDeactivateSystemUserMutation(input: $input) {
      response {
        ${responseField}
      }
      data {
        ${userFields}
      }
    }
  }`;

export const VERIFY_OTP = gql`
  mutation verifyOtpMutation($otp: Int!, $phoneNumber: String!) {
    verifyOtpMutation(otp: $otp, phoneNumber: $phoneNumber) {
      response {
        ${responseField}
      }
    }
  }
`;

export const RESEND_OTP = gql`
  mutation resendOtpMutation($phoneNumber: String) {
    resendOtpMutation(phoneNumber: $phoneNumber) {
      resendTime
      response {
        ${responseField}
      }
    }
  }
`;

export const VERIFY_PHONE_NUMBER = gql`
  mutation VerifyPhoneNumberMutation($phoneNumber: String!, $verificationType: VerificationTypeChoices!) {
    verifyPhoneNumberMutation(phoneNumber: $phoneNumber, verificationType: $verificationType) {
      response {
        ${responseField}
      }
    }
  }
`;


export const GET_USER_SUBSCRIPTION_MODULES = gql`
  query GetMyStateSubscriptionModules {
    getMyStateSubscriptionModules {
      response {
        ${responseField}
      }
      data  {
        id
        uniqueId
        isActive
        createdAt
        limited
        module
        status
      }
    }
  }
`;
