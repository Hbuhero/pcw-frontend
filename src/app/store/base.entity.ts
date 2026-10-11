import {PageMetadataObject, ResponseObject} from "../common/interfaces/global-interfaces";

export interface BaseResponse<T> {
  response?: ResponseObject;
  data?: T;
  page?: PageMetadataObject;
}
