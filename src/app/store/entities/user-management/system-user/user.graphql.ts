import {gql} from "graphql-tag";
import {basePageableGraphqlField, responseField} from "../../../base.graphql";
import { permissionFields, userRoleFields} from "../../system-configurations/user-role/user-role.graphql";

export const userFields = `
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
      countyOfResidency {
        uuid
        name
        postcode
        id
      }
      isLocked
      userType
      nidaAttachment
      isStaff
      role{
        id
        uuid
        isActive
        createdAt
        code
        name
        description
        isSystem
        permissions {
           uuid
          isActive
          createdAt
          code
          description
        }
      }
      internalUser {
        id
        uuid
        isActive
        createdAt
        type
      }

`

export const internalUserFields = `
      id
      uuid
      isActive
      createdAt
      user{
       ${userFields}
      }
      type
`

export const CREATE_INTERNAL_USER_MUTATION = gql`
  mutation CreateInternalUser($input: InternalUserProfileInput!) {
  createInternalUser(input: $input) {
    response {
        ${responseField}
      }
    data {
      ${userFields}
    }
  }
}
`;
// export const UPDATE_INTERNAL_USER_MUTATION = gql`
//  mutation UpdateInternalUser($input: InternalUserProfileInput!) {
//   updateInternalUser(input: $input) {
//     response {
//         ${responseField}
//       }
//     data {
//       ${internalUserFields}
//     }
//   }
// }
//
// `;

export const UPDATE_PROFILE_USER_MUTATION = gql`
 mutation UpdateProfile($input: UserInputObject!) {
  updateProfile(input: $input) {
    response {
        ${responseField}
      }
    data {
      ${userFields}
    }
  }
}

`;
export const DELETE_INTERNAL_USER_MUTATION = gql`
 mutation DeleteInternalUser($uuid: String!) {
  deleteInternalUser(uuid: $uuid) {
    response {
        ${responseField}
      }
  }
}

`;

// export const ASSIGH_ROLE_TO_USER = gql`
//
// `

export const GET_ALL_INTERNAL_USER_PROFILES = gql`
query GetInternalUserProfile($filtering: UserFilteringInput!) {
  getInternalUserProfile(filtering: $filtering) {
    response {
        ${responseField}
      }
    page {
        ${basePageableGraphqlField}
      }
    data {
      ${userFields}
    }
  }
}

`


// TOURIST ENDPOINTS

export const CREATE_NORMAL_USER_PROFILE = gql`
    mutation CreateProfile($input: UserInputObject!) {
    createProfile(input: $input) {
      response {
          ${responseField}
        }
      data {
        ${userFields}
      }
    }
  }
  `;

export const UPDATE_NORMAL_USER_PROFILE = gql`
    mutation UpdateProfile($input: UserInputObject!) {
    updateProfile(input: $input) {
      response {
          ${responseField}
        }
      data {
        ${userFields}
      }
    }
  }
  `;


export const DELETE_NORMAL_USER_PROFILE = gql`
    mutation DeleteProfile($uuid: String!) {
    deleteProfile(uuid: $uuid) {
      response {
          ${responseField}
        }
    }
  }
  `;

export const GET_ALL_NORMAL_USER_PROFILE = gql`
    query GetAllProfile($filtering: UserFilteringInput!) {
    getAllProfile(filtering: $filtering) {
      response {
          ${responseField}
        }
      page {
        ${basePageableGraphqlField}
      }
      data {
        ${userFields}
      }
    }
  }
  `;

export const GET_MINIMAL_PROFILE = gql`
    query GetProfileWithMinimalDetails($filtering: MinimumUserObjectFilteringObject!) {
      getProfileWithMinimalDetails(filtering: $filtering) {
      response {
          ${responseField}
        }
      data {
        uuid
        email
        firstName
        profilePhoto
        lastName
      }
    }
  }
  `;


  export const ACTIVATE_NORMAL_USER_PROFILE= gql `
  mutation ActivateProfile($input: ActivationProfileInput!) {
  activateProfile(input: $input) {
    response {
      id
      status
      code
      message
    }
    data
  }
}
  `;

  export const SET_PROFILE_PASSWORD= gql`
    mutation SetProfilePassword($input: UserResetPasswordInputObject!) {
    setProfilePassword(input: $input) {
      response {
          ${responseField}
        }
      data {
        ${userFields}
      }
    }
  }
  `;

  export const FORGOT_PASSWORD_MUTATION = gql`
  mutation ForgetPassword($email: String!) {
    forgetPassword(email: $email) {
      response {
          ${responseField}
        }
    }
  }
  `
export const RESEND_VERIFICATION_CODE= gql `
  mutation ResendActivationCode($email: String!) {
    resendActivationCode(email: $email) {
    response {
      id
      status
      code
      message
    }
    data
  }
}
  `;
