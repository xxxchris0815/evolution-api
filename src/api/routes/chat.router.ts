import { RouterBroker } from '@api/abstract/abstract.router';
import {
  ArchiveChatDto,
  BlockUserDto,
  CheckUsernameDto,
  ClearChatDto,
  DecryptPollVoteDto,
  DeleteChatDto,
  DeleteMessage,
  FetchDisappearingDurationDto,
  FetchUsernamesDto,
  getBase64FromMediaMessageDto,
  MarkChatUnreadDto,
  MarkMessageAsPlayedDto,
  MuteChatDto,
  NumberDto,
  PhoneNumberShareDto,
  PinChatDto,
  PrivacySettingDto,
  ProfileNameDto,
  ProfilePictureDto,
  ProfileStatusDto,
  ReadMessageDto,
  ResolveUsernameDto,
  SendPresenceDto,
  StarMessageDto,
  UpdateContactDto,
  UpdateMessageDto,
  UpdateUsernameDto,
  UpdateUsernameKeyDto,
  WhatsAppNumberDto,
} from '@api/dto/chat.dto';
import { InstanceDto } from '@api/dto/instance.dto';
import { Query } from '@api/repository/repository.service';
import { chatController } from '@api/server.module';
import { Contact, Message, MessageUpdate } from '@prisma/client';
import {
  archiveChatSchema,
  blockUserSchema,
  checkUsernameSchema,
  clearChatSchema,
  contactValidateSchema,
  decryptPollVoteSchema,
  deleteChatSchema,
  deleteMessageSchema,
  fetchDisappearingDurationSchema,
  fetchLidSchema,
  fetchUsernamesSchema,
  markChatUnreadSchema,
  markMessageAsPlayedSchema,
  messageUpSchema,
  messageValidateSchema,
  muteChatSchema,
  phoneNumberShareSchema,
  pinChatSchema,
  presenceSchema,
  privacySettingsSchema,
  profileNameSchema,
  profilePictureSchema,
  profileSchema,
  profileStatusSchema,
  readMessageSchema,
  resolveUsernameSchema,
  starMessageSchema,
  updateContactSchema,
  updateMessageSchema,
  updateUsernameKeySchema,
  updateUsernameSchema,
  whatsappNumberSchema,
} from '@validate/validate.schema';
import { RequestHandler, Router } from 'express';

import { HttpStatus } from './index.router';

export class ChatRouter extends RouterBroker {
  constructor(...guards: RequestHandler[]) {
    super();
    this.router
      .post(this.routerPath('whatsappNumbers'), ...guards, async (req, res) => {
        try {
          const response = await this.dataValidate<WhatsAppNumberDto>({
            request: req,
            schema: whatsappNumberSchema,
            ClassRef: WhatsAppNumberDto,
            execute: (instance, data) => chatController.whatsappNumber(instance, data),
          });

          return res.status(HttpStatus.OK).json(response);
        } catch (error) {
          console.log(error);
          return res.status(HttpStatus.BAD_REQUEST).json(error);
        }
      })
      .post(this.routerPath('markMessageAsRead'), ...guards, async (req, res) => {
        const response = await this.dataValidate<ReadMessageDto>({
          request: req,
          schema: readMessageSchema,
          ClassRef: ReadMessageDto,
          execute: (instance, data) => chatController.readMessage(instance, data),
        });

        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('markMessageAsPlayed'), ...guards, async (req, res) => {
        const response = await this.dataValidate<MarkMessageAsPlayedDto>({
          request: req,
          schema: markMessageAsPlayedSchema,
          ClassRef: MarkMessageAsPlayedDto,
          execute: (instance, data) => chatController.markMessageAsPlayed(instance, data),
        });

        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('archiveChat'), ...guards, async (req, res) => {
        const response = await this.dataValidate<ArchiveChatDto>({
          request: req,
          schema: archiveChatSchema,
          ClassRef: ArchiveChatDto,
          execute: (instance, data) => chatController.archiveChat(instance, data),
        });

        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('markChatUnread'), ...guards, async (req, res) => {
        const response = await this.dataValidate<MarkChatUnreadDto>({
          request: req,
          schema: markChatUnreadSchema,
          ClassRef: MarkChatUnreadDto,
          execute: (instance, data) => chatController.markChatUnread(instance, data),
        });

        return res.status(HttpStatus.CREATED).json(response);
      })
      .delete(this.routerPath('deleteMessageForEveryone'), ...guards, async (req, res) => {
        const response = await this.dataValidate<DeleteMessage>({
          request: req,
          schema: deleteMessageSchema,
          ClassRef: DeleteMessage,
          execute: (instance, data) => chatController.deleteMessage(instance, data),
        });

        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('fetchProfilePictureUrl'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NumberDto>({
          request: req,
          schema: profilePictureSchema,
          ClassRef: NumberDto,
          execute: (instance, data) => chatController.fetchProfilePicture(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('getBase64FromMediaMessage'), ...guards, async (req, res) => {
        const response = await this.dataValidate<getBase64FromMediaMessageDto>({
          request: req,
          schema: null,
          ClassRef: getBase64FromMediaMessageDto,
          execute: (instance, data) => chatController.getBase64FromMediaMessage(instance, data),
        });

        return res.status(HttpStatus.CREATED).json(response);
      })
      // TODO: corrigir updateMessage para medias tambem
      .post(this.routerPath('updateMessage'), ...guards, async (req, res) => {
        const response = await this.dataValidate<UpdateMessageDto>({
          request: req,
          schema: updateMessageSchema,
          ClassRef: UpdateMessageDto,
          execute: (instance, data) => chatController.updateMessage(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('sendPresence'), ...guards, async (req, res) => {
        const response = await this.dataValidate<null>({
          request: req,
          schema: presenceSchema,
          ClassRef: SendPresenceDto,
          execute: (instance, data) => chatController.sendPresence(instance, data),
        });

        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('updateBlockStatus'), ...guards, async (req, res) => {
        const response = await this.dataValidate<BlockUserDto>({
          request: req,
          schema: blockUserSchema,
          ClassRef: BlockUserDto,
          execute: (instance, data) => chatController.blockUser(instance, data),
        });

        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('findContacts'), ...guards, async (req, res) => {
        const response = await this.dataValidate<Query<Contact>>({
          request: req,
          schema: contactValidateSchema,
          ClassRef: Query<Contact>,
          execute: (instance, data) => chatController.fetchContacts(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('findMessages'), ...guards, async (req, res) => {
        const response = await this.dataValidate<Query<Message>>({
          request: req,
          schema: messageValidateSchema,
          ClassRef: Query<Message>,
          execute: (instance, data) => chatController.fetchMessages(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('findStatusMessage'), ...guards, async (req, res) => {
        const response = await this.dataValidate<Query<MessageUpdate>>({
          request: req,
          schema: messageUpSchema,
          ClassRef: Query<MessageUpdate>,
          execute: (instance, data) => chatController.fetchStatusMessage(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('findChats'), ...guards, async (req, res) => {
        const response = await this.dataValidate<Query<Contact>>({
          request: req,
          schema: contactValidateSchema,
          ClassRef: Query<Contact>,
          execute: (instance, data) => chatController.fetchChats(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .get(this.routerPath('findChatByRemoteJid'), ...guards, async (req, res) => {
        const instance = req.params as unknown as InstanceDto;
        const { remoteJid } = req.query as unknown as { remoteJid: string };
        if (!remoteJid) {
          return res.status(HttpStatus.BAD_REQUEST).json({ error: 'remoteJid is a required query parameter' });
        }
        const response = await chatController.findChatByRemoteJid(instance, remoteJid);

        return res.status(HttpStatus.OK).json(response);
      })
      // Profile routes
      .post(this.routerPath('fetchBusinessProfile'), ...guards, async (req, res) => {
        const response = await this.dataValidate<ProfilePictureDto>({
          request: req,
          schema: profilePictureSchema,
          ClassRef: ProfilePictureDto,
          execute: (instance, data) => chatController.fetchBusinessProfile(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('fetchProfile'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NumberDto>({
          request: req,
          schema: profileSchema,
          ClassRef: NumberDto,
          execute: (instance, data) => chatController.fetchProfile(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('fetchLid'), ...guards, async (req, res) => {
        const response = await this.dataValidate<NumberDto>({
          request: req,
          schema: fetchLidSchema,
          ClassRef: NumberDto,
          execute: (instance, data) => chatController.fetchLid(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('updateProfileName'), ...guards, async (req, res) => {
        const response = await this.dataValidate<ProfileNameDto>({
          request: req,
          schema: profileNameSchema,
          ClassRef: ProfileNameDto,
          execute: (instance, data) => chatController.updateProfileName(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('updateProfileStatus'), ...guards, async (req, res) => {
        const response = await this.dataValidate<ProfileStatusDto>({
          request: req,
          schema: profileStatusSchema,
          ClassRef: ProfileStatusDto,
          execute: (instance, data) => chatController.updateProfileStatus(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('updateProfilePicture'), ...guards, async (req, res) => {
        const response = await this.dataValidate<ProfilePictureDto>({
          request: req,
          schema: profilePictureSchema,
          ClassRef: ProfilePictureDto,
          execute: (instance, data) => chatController.updateProfilePicture(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .delete(this.routerPath('removeProfilePicture'), ...guards, async (req, res) => {
        const response = await this.dataValidate<ProfilePictureDto>({
          request: req,
          schema: profilePictureSchema,
          ClassRef: ProfilePictureDto,
          execute: (instance) => chatController.removeProfilePicture(instance),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .get(this.routerPath('fetchPrivacySettings'), ...guards, async (req, res) => {
        const response = await this.dataValidate<InstanceDto>({
          request: req,
          schema: null,
          ClassRef: InstanceDto,
          execute: (instance) => chatController.fetchPrivacySettings(instance),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('updatePrivacySettings'), ...guards, async (req, res) => {
        const response = await this.dataValidate<PrivacySettingDto>({
          request: req,
          schema: privacySettingsSchema,
          ClassRef: PrivacySettingDto,
          execute: (instance, data) => chatController.updatePrivacySettings(instance, data),
        });

        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('updateContact'), ...guards, async (req, res) => {
        const response = await this.dataValidate<UpdateContactDto>({
          request: req,
          schema: updateContactSchema,
          ClassRef: UpdateContactDto,
          execute: (instance, data) => chatController.updateContact(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('resolveUsername'), ...guards, async (req, res) => {
        const response = await this.dataValidate<ResolveUsernameDto>({
          request: req,
          schema: resolveUsernameSchema,
          ClassRef: ResolveUsernameDto,
          execute: (instance, data) => chatController.resolveUsername(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('checkUsername'), ...guards, async (req, res) => {
        const response = await this.dataValidate<CheckUsernameDto>({
          request: req,
          schema: checkUsernameSchema,
          ClassRef: CheckUsernameDto,
          execute: (instance, data) => chatController.checkUsername(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .get(this.routerPath('username'), ...guards, async (req, res) => {
        const instance = req.params as unknown as InstanceDto;
        const response = await chatController.fetchUsername(instance);

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('updateUsername'), ...guards, async (req, res) => {
        const response = await this.dataValidate<UpdateUsernameDto>({
          request: req,
          schema: updateUsernameSchema,
          ClassRef: UpdateUsernameDto,
          execute: (instance, data) => chatController.updateUsername(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('updateUsernameKey'), ...guards, async (req, res) => {
        const response = await this.dataValidate<UpdateUsernameKeyDto>({
          request: req,
          schema: updateUsernameKeySchema,
          ClassRef: UpdateUsernameKeyDto,
          execute: (instance, data) => chatController.updateUsernameKey(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('fetchUsernames'), ...guards, async (req, res) => {
        const response = await this.dataValidate<FetchUsernamesDto>({
          request: req,
          schema: fetchUsernamesSchema,
          ClassRef: FetchUsernamesDto,
          execute: (instance, data) => chatController.fetchUsernames(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('getPollVote'), ...guards, async (req, res) => {
        const response = await this.dataValidate<DecryptPollVoteDto>({
          request: req,
          schema: decryptPollVoteSchema,
          ClassRef: DecryptPollVoteDto,
          execute: (instance, data) => chatController.decryptPollVote(instance, data),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('findChannels'), ...guards, async (req, res) => {
        const response = await this.dataValidate({
          request: req,
          schema: contactValidateSchema,
          ClassRef: Query<Contact>,
          execute: (instance, query) => chatController.fetchChannels(instance, query as Query<Contact>),
        });

        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('pinChat'), ...guards, async (req, res) => {
        const response = await this.dataValidate<PinChatDto>({
          request: req,
          schema: pinChatSchema,
          ClassRef: PinChatDto,
          execute: (instance, data) => chatController.pinChat(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('muteChat'), ...guards, async (req, res) => {
        const response = await this.dataValidate<MuteChatDto>({
          request: req,
          schema: muteChatSchema,
          ClassRef: MuteChatDto,
          execute: (instance, data) => chatController.muteChat(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('starMessage'), ...guards, async (req, res) => {
        const response = await this.dataValidate<StarMessageDto>({
          request: req,
          schema: starMessageSchema,
          ClassRef: StarMessageDto,
          execute: (instance, data) => chatController.starMessage(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('clearChat'), ...guards, async (req, res) => {
        const response = await this.dataValidate<ClearChatDto>({
          request: req,
          schema: clearChatSchema,
          ClassRef: ClearChatDto,
          execute: (instance, data) => chatController.clearChat(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('deleteChat'), ...guards, async (req, res) => {
        const response = await this.dataValidate<DeleteChatDto>({
          request: req,
          schema: deleteChatSchema,
          ClassRef: DeleteChatDto,
          execute: (instance, data) => chatController.deleteChat(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .get(this.routerPath('fetchBlocklist'), ...guards, async (req, res) => {
        const response = await this.dataValidate({
          request: req,
          schema: null,
          ClassRef: NumberDto,
          execute: (instance) => chatController.fetchBlocklist(instance),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('fetchDisappearingDuration'), ...guards, async (req, res) => {
        const response = await this.dataValidate<FetchDisappearingDurationDto>({
          request: req,
          schema: fetchDisappearingDurationSchema,
          ClassRef: FetchDisappearingDurationDto,
          execute: (instance, data) => chatController.fetchDisappearingDuration(instance, data),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .get(this.routerPath('fetchAccountReachoutTimelock'), ...guards, async (req, res) => {
        const response = await this.dataValidate({
          request: req,
          schema: null,
          ClassRef: NumberDto,
          execute: (instance) => chatController.fetchAccountReachoutTimelock(instance),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .get(this.routerPath('fetchNewChatMessageCap'), ...guards, async (req, res) => {
        const response = await this.dataValidate({
          request: req,
          schema: null,
          ClassRef: NumberDto,
          execute: (instance) => chatController.fetchNewChatMessageCap(instance),
        });
        return res.status(HttpStatus.OK).json(response);
      })
      .post(this.routerPath('requestPhoneNumber'), ...guards, async (req, res) => {
        const response = await this.dataValidate<PhoneNumberShareDto>({
          request: req,
          schema: phoneNumberShareSchema,
          ClassRef: PhoneNumberShareDto,
          execute: (instance, data) => chatController.requestPhoneNumber(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      })
      .post(this.routerPath('sharePhoneNumber'), ...guards, async (req, res) => {
        const response = await this.dataValidate<PhoneNumberShareDto>({
          request: req,
          schema: phoneNumberShareSchema,
          ClassRef: PhoneNumberShareDto,
          execute: (instance, data) => chatController.sharePhoneNumber(instance, data),
        });
        return res.status(HttpStatus.CREATED).json(response);
      });
  }

  public readonly router: Router = Router();
}
