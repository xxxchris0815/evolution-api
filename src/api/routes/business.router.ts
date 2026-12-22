import { RouterBroker } from '@api/abstract/abstract.router';
import {
  AssignChatDto,
  AssignedChatsDto,
  ChatAssignmentDto,
  OrderDetailsDto,
  ProductCreateDto,
  ProductDeleteDto,
  ProductUpdateDto,
  QuickReplyDto,
  RemoveCoverPhotoDto,
  RemoveQuickReplyDto,
  UnassignChatDto,
  UpdateBussinesProfileDto,
  UpdateCoverPhotoDto,
} from '@api/dto/business.dto';
import { NumberDto } from '@api/dto/chat.dto';
import { businessController } from '@api/server.module';
import { createMetaErrorResponse } from '@utils/errorResponse';
import {
  assignChatSchema,
  assignedChatsSchema,
  catalogSchema,
  chatAssignmentSchema,
  collectionsSchema,
  orderDetailsSchema,
  productCreateSchema,
  productDeleteSchema,
  productUpdateSchema,
  quickReplySchema,
  removeCoverPhotoSchema,
  removeQuickReplySchema,
  unassignChatSchema,
  updateBussinesProfileSchema,
  updateCoverPhotoSchema,
} from '@validate/validate.schema';
import { RequestHandler, Router } from 'express';

import { HttpStatus } from './index.router';

export class BusinessRouter extends RouterBroker {
  constructor(...guards: RequestHandler[]) {
    super();
    this.router
      .post(this.routerPath('getCatalog'), ...guards, async (req, res) => {
        try {
          const response = await this.dataValidate<NumberDto>({
            request: req,
            schema: catalogSchema,
            ClassRef: NumberDto,
            execute: (instance, data) => businessController.fetchCatalog(instance, data),
          });

          return res.status(HttpStatus.OK).json(response);
        } catch (error) {
          // Log error for debugging
          console.error('Business catalog error:', error);

          // Use utility function to create standardized error response
          const errorResponse = createMetaErrorResponse(error, 'business_catalog');
          return res.status(errorResponse.status).json(errorResponse);
        }
      })

      .post(this.routerPath('getCollections'), ...guards, async (req, res) => {
        try {
          const response = await this.dataValidate<NumberDto>({
            request: req,
            schema: collectionsSchema,
            ClassRef: NumberDto,
            execute: (instance, data) => businessController.fetchCollections(instance, data),
          });

          return res.status(HttpStatus.OK).json(response);
        } catch (error) {
          // Log error for debugging
          console.error('Business collections error:', error);

          // Use utility function to create standardized error response
          const errorResponse = createMetaErrorResponse(error, 'business_collections');
          return res.status(errorResponse.status).json(errorResponse);
        }
      })
      .post(this.routerPath('addOrEditQuickReply'), ...guards, async (req, res) => {
        const response = await this.dataValidate<QuickReplyDto>({
          request: req,
          schema: quickReplySchema,
          ClassRef: QuickReplyDto,
          execute: (instance, data) => businessController.addOrEditQuickReply(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('removeQuickReply'), ...guards, async (req, res) => {
        const response = await this.dataValidate<RemoveQuickReplyDto>({
          request: req,
          schema: removeQuickReplySchema,
          ClassRef: RemoveQuickReplyDto,
          execute: (instance, data) => businessController.removeQuickReply(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .get(this.routerPath('getAgents'), ...guards, async (req, res) => {
        const response = await this.dataValidate({
          request: req,
          schema: null,
          ClassRef: NumberDto,
          execute: (instance) => businessController.getAgents(instance),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('assignChat'), ...guards, async (req, res) => {
        const response = await this.dataValidate<AssignChatDto>({
          request: req,
          schema: assignChatSchema,
          ClassRef: AssignChatDto,
          execute: (instance, data) => businessController.assignChat(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('unassignChat'), ...guards, async (req, res) => {
        const response = await this.dataValidate<UnassignChatDto>({
          request: req,
          schema: unassignChatSchema,
          ClassRef: UnassignChatDto,
          execute: (instance, data) => businessController.unassignChat(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('getChatAssignment'), ...guards, async (req, res) => {
        const response = await this.dataValidate<ChatAssignmentDto>({
          request: req,
          schema: chatAssignmentSchema,
          ClassRef: ChatAssignmentDto,
          execute: (instance, data) => businessController.getChatAssignment(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('getAssignedChats'), ...guards, async (req, res) => {
        const response = await this.dataValidate<AssignedChatsDto>({
          request: req,
          schema: assignedChatsSchema,
          ClassRef: AssignedChatsDto,
          execute: (instance, data) => businessController.getAssignedChats(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('productCreate'), ...guards, async (req, res) => {
        const response = await this.dataValidate<ProductCreateDto>({
          request: req,
          schema: productCreateSchema,
          ClassRef: ProductCreateDto,
          execute: (instance, data) => businessController.productCreate(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('productUpdate'), ...guards, async (req, res) => {
        const response = await this.dataValidate<ProductUpdateDto>({
          request: req,
          schema: productUpdateSchema,
          ClassRef: ProductUpdateDto,
          execute: (instance, data) => businessController.productUpdate(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('productDelete'), ...guards, async (req, res) => {
        const response = await this.dataValidate<ProductDeleteDto>({
          request: req,
          schema: productDeleteSchema,
          ClassRef: ProductDeleteDto,
          execute: (instance, data) => businessController.productDelete(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('getOrderDetails'), ...guards, async (req, res) => {
        const response = await this.dataValidate<OrderDetailsDto>({
          request: req,
          schema: orderDetailsSchema,
          ClassRef: OrderDetailsDto,
          execute: (instance, data) => businessController.getOrderDetails(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('updateBussinesProfile'), ...guards, async (req, res) => {
        const response = await this.dataValidate<UpdateBussinesProfileDto>({
          request: req,
          schema: updateBussinesProfileSchema,
          ClassRef: UpdateBussinesProfileDto,
          execute: (instance, data) => businessController.updateBussinesProfile(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('updateCoverPhoto'), ...guards, async (req, res) => {
        const response = await this.dataValidate<UpdateCoverPhotoDto>({
          request: req,
          schema: updateCoverPhotoSchema,
          ClassRef: UpdateCoverPhotoDto,
          execute: (instance, data) => businessController.updateCoverPhoto(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('removeCoverPhoto'), ...guards, async (req, res) => {
        const response = await this.dataValidate<RemoveCoverPhotoDto>({
          request: req,
          schema: removeCoverPhotoSchema,
          ClassRef: RemoveCoverPhotoDto,
          execute: (instance, data) => businessController.removeCoverPhoto(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      });
  }

  public readonly router: Router = Router();
}
