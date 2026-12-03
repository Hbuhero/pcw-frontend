import gql from 'graphql-tag';

/** The signed-in person's own profile, as `meQuery` and `updateMyProfile` return it. */
export const PROFILE_FIELDS = `uid email firstName middleName lastName fullName phone gender dateOfBirth photo hasPassword`;

export const ME = gql`query PcwMe {
  meQuery { status message data {
    authorities roles { name }
    attributes { ${PROFILE_FIELDS} }
  } }
}`;
export const CHANGE_PASSWORD = gql`mutation PcwChangeMyPassword($input: ChangePasswordInput!) {
  changeMyPassword(input: $input) { status code message }
}`;

export const UPDATE_PROFILE = gql`mutation PcwUpdateMyProfile($input: UpdateProfileInput!) {
  updateMyProfile(input: $input) { status code message data { ${PROFILE_FIELDS} } }
}`;
