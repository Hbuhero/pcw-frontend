import { BaseModel } from '../../../../common/interfaces/data.interfaces';

export interface Moments extends BaseModel {
  description?: string;
  approvalStatus?: string;
  rejectionReason?: string;
  approvedBy?: {
    uuid?: string;
    id?: string;
    isActive?: boolean;
    createdAt?: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    profilePhoto?: string;
  };
  likesCount?: number;
  commentsCount?: number;
}

export enum MomentApprovalStatusEnum {
  DRAFT = 'DRAFT',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export function approvalStatusStyle(status: MomentApprovalStatusEnum) {
  let style = '';
  switch (status) {
    case MomentApprovalStatusEnum.APPROVED:
      style = 'ea-chip green';
      break;
    case MomentApprovalStatusEnum.REJECTED:
      style = 'ea-chip rose';
      break;

    default:
      style = 'ea-chip';
      break;
  }
  return style;
}

export function momentMapFunction(moment: Moments) {
  return {
    ...moment,
    approvalStatus : moment.approvalStatus =='DRAFT' ? 'ON REVIEW' : moment.approvalStatus
  
  }
}