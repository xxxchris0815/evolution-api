import { RouterBroker } from '@api/abstract/abstract.router';
import {
  NewsletterChangeOwnerDto,
  NewsletterCreateDto,
  NewsletterDemoteDto,
  NewsletterFetchMessagesDto,
  NewsletterJidDto,
  NewsletterMetadataDto,
  NewsletterReactMessageDto,
  NewsletterUpdateDescriptionDto,
  NewsletterUpdateDto,
  NewsletterUpdateNameDto,
  NewsletterUpdatePictureDto,
} from '@api/dto/newsletter.dto';
import { newsletterController } from '@api/server.module';
import {
  newsletterChangeOwnerSchema,
  newsletterCreateSchema,
  newsletterDemoteSchema,
  newsletterFetchMessagesSchema,
  newsletterJidSchema,
  newsletterMetadataSchema,
  newsletterReactMessageSchema,
  newsletterUpdateDescriptionSchema,
  newsletterUpdateNameSchema,
  newsletterUpdatePictureSchema,
  newsletterUpdateSchema,
} from '@validate/validate.schema';
import { RequestHandler, Router } from 'express';

import { HttpStatus } from './index.router';

export class NewsletterRouter extends RouterBroker {
  constructor(...guards: RequestHandler[]) {
    super();
    this.router
      .post(this.routerPath('create'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterCreateDto>({
          request: req,
          schema: newsletterCreateSchema,
          ClassRef: NewsletterCreateDto,
          execute: (instance, data) => newsletterController.create(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('update'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterUpdateDto>({
          request: req,
          schema: newsletterUpdateSchema,
          ClassRef: NewsletterUpdateDto,
          execute: (instance, data) => newsletterController.update(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('subscribers'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterJidDto>({
          request: req,
          schema: newsletterJidSchema,
          ClassRef: NewsletterJidDto,
          execute: (instance, data) => newsletterController.subscribers(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('metadata'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterMetadataDto>({
          request: req,
          schema: newsletterMetadataSchema,
          ClassRef: NewsletterMetadataDto,
          execute: (instance, data) => newsletterController.metadata(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('follow'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterJidDto>({
          request: req,
          schema: newsletterJidSchema,
          ClassRef: NewsletterJidDto,
          execute: (instance, data) => newsletterController.follow(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('unfollow'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterJidDto>({
          request: req,
          schema: newsletterJidSchema,
          ClassRef: NewsletterJidDto,
          execute: (instance, data) => newsletterController.unfollow(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('mute'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterJidDto>({
          request: req,
          schema: newsletterJidSchema,
          ClassRef: NewsletterJidDto,
          execute: (instance, data) => newsletterController.mute(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('unmute'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterJidDto>({
          request: req,
          schema: newsletterJidSchema,
          ClassRef: NewsletterJidDto,
          execute: (instance, data) => newsletterController.unmute(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('updateName'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterUpdateNameDto>({
          request: req,
          schema: newsletterUpdateNameSchema,
          ClassRef: NewsletterUpdateNameDto,
          execute: (instance, data) => newsletterController.updateName(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('updateDescription'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterUpdateDescriptionDto>({
          request: req,
          schema: newsletterUpdateDescriptionSchema,
          ClassRef: NewsletterUpdateDescriptionDto,
          execute: (instance, data) => newsletterController.updateDescription(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('updatePicture'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterUpdatePictureDto>({
          request: req,
          schema: newsletterUpdatePictureSchema,
          ClassRef: NewsletterUpdatePictureDto,
          execute: (instance, data) => newsletterController.updatePicture(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('removePicture'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterJidDto>({
          request: req,
          schema: newsletterJidSchema,
          ClassRef: NewsletterJidDto,
          execute: (instance, data) => newsletterController.removePicture(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('reactMessage'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterReactMessageDto>({
          request: req,
          schema: newsletterReactMessageSchema,
          ClassRef: NewsletterReactMessageDto,
          execute: (instance, data) => newsletterController.reactMessage(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('fetchMessages'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterFetchMessagesDto>({
          request: req,
          schema: newsletterFetchMessagesSchema,
          ClassRef: NewsletterFetchMessagesDto,
          execute: (instance, data) => newsletterController.fetchMessages(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('subscribeUpdates'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterJidDto>({
          request: req,
          schema: newsletterJidSchema,
          ClassRef: NewsletterJidDto,
          execute: (instance, data) => newsletterController.subscribeUpdates(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('adminCount'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterJidDto>({
          request: req,
          schema: newsletterJidSchema,
          ClassRef: NewsletterJidDto,
          execute: (instance, data) => newsletterController.adminCount(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('changeOwner'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterChangeOwnerDto>({
          request: req,
          schema: newsletterChangeOwnerSchema,
          ClassRef: NewsletterChangeOwnerDto,
          execute: (instance, data) => newsletterController.changeOwner(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('demote'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterDemoteDto>({
          request: req,
          schema: newsletterDemoteSchema,
          ClassRef: NewsletterDemoteDto,
          execute: (instance, data) => newsletterController.demote(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('delete'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NewsletterJidDto>({
          request: req,
          schema: newsletterJidSchema,
          ClassRef: NewsletterJidDto,
          execute: (instance, data) => newsletterController.remove(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      });
  }

  public readonly router: Router = Router();
}
