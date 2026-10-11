import {createFeature, createReducer, on} from '@ngrx/store';
import {createEntityAdapter, EntityAdapter, EntityState} from '@ngrx/entity';
import {Street} from './street.model';
import {StreetActions} from './street.actions';

export const streetsFeatureKey = 'streets';

export interface State extends EntityState<Street> {
  // additional entities state properties
  loading: boolean;
}

export const adapter: EntityAdapter<Street> = createEntityAdapter<Street>();

export const initialState: State = adapter.getInitialState({
  // additional entity state properties
  loading: false,
});

export const reducer = createReducer(
  initialState,
  on(StreetActions.addStreet,
    (state, action) => adapter.addOne(action.street, state)
  ),
  on(StreetActions.upsertStreet,
    (state, action) => adapter.upsertOne(action.street, state)
  ),
  on(StreetActions.addStreets,
    (state, action) => adapter.addMany(action.streets, state)
  ),
  on(StreetActions.streetsLoadingState, ((state, action) => {
      return {...state, loading: action?.loading};
    })
  ),
  on(StreetActions.upsertStreets,
    (state, action) => adapter.upsertMany(action.streets, state)
  ),
  on(StreetActions.updateStreet,
    (state, action) => adapter.updateOne(action.street, state)
  ),
  on(StreetActions.updateStreets,
    (state, action) => adapter.updateMany(action.streets, state)
  ),
  on(StreetActions.deleteStreet,
    (state, action) => adapter.removeOne(action.id, state)
  ),
  on(StreetActions.deleteStreets,
    (state, action) => adapter.removeMany(action.ids, state)
  ),
  on(StreetActions.loadStreets,
    (state, action) => adapter.setAll(action.streets, {...state, loading: false})
  ),
  on(StreetActions.clearStreets,
    state => adapter.removeAll(state)
  ),
);

export const streetsFeature = createFeature({
  name: streetsFeatureKey,
  reducer,
  extraSelectors: ({ selectStreetsState }) => ({
    ...adapter.getSelectors(selectStreetsState)
  }),
});

export const {
  selectIds,
  selectEntities,
  selectAll,
  selectTotal,
} = adapter.getSelectors();

export const getLoading = (state: State) => state.loading;
