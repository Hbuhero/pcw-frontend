import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { Update } from '@ngrx/entity';
import {AuthUserProfile} from "./auth-user.model";


export const AuthUserActions = createActionGroup({
  source: 'AuthUser/API',
  events: {
    'Load AuthUsers': props<{ authUsers: AuthUserProfile[] }>(),
    'Add AuthUser': props<{ authUser: AuthUserProfile }>(),
    'Upsert AuthUser': props<{ authUser: AuthUserProfile }>(),
    'Add AuthUsers': props<{ authUsers: AuthUserProfile[] }>(),
    'Upsert AuthUsers': props<{ authUsers: AuthUserProfile[] }>(),
    'Update AuthUser': props<{ authUser: Update<AuthUserProfile> }>(),
    'Update AuthUsers': props<{ authUsers: Update<AuthUserProfile>[] }>(),
    'Delete AuthUser': props<{ id: string }>(),
    'Delete AuthUsers': props<{ ids: string[] }>(),
    'Clear AuthUsers': emptyProps(),

    // EFFECT ACTIONS

    //for clearing store
    'Logout': emptyProps,
  }
});
