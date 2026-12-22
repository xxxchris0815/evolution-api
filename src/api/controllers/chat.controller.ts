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
import { WAMonitoringService } from '@api/services/monitor.service';
import { Contact, Message, MessageUpdate } from '@prisma/client';
import { assertPublicMediaUrl } from '@utils/outboundAddress';

export class ChatController {
  constructor(private readonly waMonitor: WAMonitoringService) {}

  public async whatsappNumber({ instanceName }: InstanceDto, data: WhatsAppNumberDto) {
    return await this.waMonitor.waInstances[instanceName].whatsappNumber(data);
  }

  public async readMessage({ instanceName }: InstanceDto, data: ReadMessageDto) {
    return await this.waMonitor.waInstances[instanceName].markMessageAsRead(data);
  }

  public async markMessageAsPlayed({ instanceName }: InstanceDto, data: MarkMessageAsPlayedDto) {
    return await this.waMonitor.waInstances[instanceName].markMessageAsPlayed(data);
  }

  public async archiveChat({ instanceName }: InstanceDto, data: ArchiveChatDto) {
    return await this.waMonitor.waInstances[instanceName].archiveChat(data);
  }

  public async markChatUnread({ instanceName }: InstanceDto, data: MarkChatUnreadDto) {
    return await this.waMonitor.waInstances[instanceName].markChatUnread(data);
  }

  public async deleteMessage({ instanceName }: InstanceDto, data: DeleteMessage) {
    return await this.waMonitor.waInstances[instanceName].deleteMessage(data);
  }

  public async fetchProfilePicture({ instanceName }: InstanceDto, data: NumberDto) {
    return await this.waMonitor.waInstances[instanceName].profilePicture(data.number);
  }

  public async fetchProfile({ instanceName }: InstanceDto, data: NumberDto) {
    return await this.waMonitor.waInstances[instanceName].fetchProfile(instanceName, data.number);
  }

  public async fetchLid({ instanceName }: InstanceDto, data: NumberDto) {
    return await this.waMonitor.waInstances[instanceName].getLid(data.number);
  }

  public async fetchContacts({ instanceName }: InstanceDto, query: Query<Contact>) {
    return await this.waMonitor.waInstances[instanceName].fetchContacts(query);
  }

  public async getBase64FromMediaMessage({ instanceName }: InstanceDto, data: getBase64FromMediaMessageDto) {
    return await this.waMonitor.waInstances[instanceName].getBase64FromMediaMessage(data);
  }

  public async fetchMessages({ instanceName }: InstanceDto, query: Query<Message>) {
    return await this.waMonitor.waInstances[instanceName].fetchMessages(query);
  }

  public async fetchStatusMessage({ instanceName }: InstanceDto, query: Query<MessageUpdate>) {
    return await this.waMonitor.waInstances[instanceName].fetchStatusMessage(query);
  }

  public async fetchChats({ instanceName }: InstanceDto, query: Query<Contact>) {
    return await this.waMonitor.waInstances[instanceName].fetchChats(query);
  }

  public async findChatByRemoteJid({ instanceName }: InstanceDto, remoteJid: string) {
    return await this.waMonitor.waInstances[instanceName].findChatByRemoteJid(remoteJid);
  }

  public async sendPresence({ instanceName }: InstanceDto, data: SendPresenceDto) {
    return await this.waMonitor.waInstances[instanceName].sendPresence(data);
  }

  public async fetchPrivacySettings({ instanceName }: InstanceDto) {
    return await this.waMonitor.waInstances[instanceName].fetchPrivacySettings();
  }

  public async updatePrivacySettings({ instanceName }: InstanceDto, data: PrivacySettingDto) {
    return await this.waMonitor.waInstances[instanceName].updatePrivacySettings(data);
  }

  public async fetchBusinessProfile({ instanceName }: InstanceDto, data: ProfilePictureDto) {
    return await this.waMonitor.waInstances[instanceName].fetchBusinessProfile(data.number);
  }

  public async updateProfileName({ instanceName }: InstanceDto, data: ProfileNameDto) {
    return await this.waMonitor.waInstances[instanceName].updateProfileName(data.name);
  }

  public async updateProfileStatus({ instanceName }: InstanceDto, data: ProfileStatusDto) {
    return await this.waMonitor.waInstances[instanceName].updateProfileStatus(data.status);
  }

  public async updateProfilePicture({ instanceName }: InstanceDto, data: ProfilePictureDto) {
    await assertPublicMediaUrl(data.picture);
    return await this.waMonitor.waInstances[instanceName].updateProfilePicture(data.picture);
  }

  public async updateContact({ instanceName }: InstanceDto, data: UpdateContactDto) {
    return await this.waMonitor.waInstances[instanceName].updateContact(data);
  }

  public async resolveUsername({ instanceName }: InstanceDto, data: ResolveUsernameDto) {
    return await this.waMonitor.waInstances[instanceName].resolveUsername(data);
  }

  public async checkUsername({ instanceName }: InstanceDto, data: CheckUsernameDto) {
    return await this.waMonitor.waInstances[instanceName].checkUsername(data);
  }

  public async fetchUsername({ instanceName }: InstanceDto) {
    return await this.waMonitor.waInstances[instanceName].fetchOwnUsername();
  }

  public async updateUsername({ instanceName }: InstanceDto, data: UpdateUsernameDto) {
    return await this.waMonitor.waInstances[instanceName].updateOwnUsername(data);
  }

  public async updateUsernameKey({ instanceName }: InstanceDto, data: UpdateUsernameKeyDto) {
    return await this.waMonitor.waInstances[instanceName].updateOwnUsernameKey(data);
  }

  public async fetchUsernames({ instanceName }: InstanceDto, data: FetchUsernamesDto) {
    return await this.waMonitor.waInstances[instanceName].fetchUsernames(data);
  }

  public async removeProfilePicture({ instanceName }: InstanceDto) {
    return await this.waMonitor.waInstances[instanceName].removeProfilePicture();
  }

  public async updateMessage({ instanceName }: InstanceDto, data: UpdateMessageDto) {
    return await this.waMonitor.waInstances[instanceName].updateMessage(data);
  }

  public async blockUser({ instanceName }: InstanceDto, data: BlockUserDto) {
    return await this.waMonitor.waInstances[instanceName].blockUser(data);
  }

  public async decryptPollVote({ instanceName }: InstanceDto, data: DecryptPollVoteDto) {
    const pollCreationMessageKey = {
      id: data.message.key.id,
      remoteJid: data.remoteJid,
    };
    return await this.waMonitor.waInstances[instanceName].baileysDecryptPollVote(pollCreationMessageKey);
  }

  public async fetchChannels({ instanceName }: InstanceDto, query: Query<Contact>) {
    return await this.waMonitor.waInstances[instanceName].fetchChannels(query);
  }

  public async pinChat({ instanceName }: InstanceDto, data: PinChatDto) {
    return await this.waMonitor.waInstances[instanceName].pinChat(data);
  }

  public async muteChat({ instanceName }: InstanceDto, data: MuteChatDto) {
    return await this.waMonitor.waInstances[instanceName].muteChat(data);
  }

  public async starMessage({ instanceName }: InstanceDto, data: StarMessageDto) {
    return await this.waMonitor.waInstances[instanceName].starMessage(data);
  }

  public async clearChat({ instanceName }: InstanceDto, data: ClearChatDto) {
    return await this.waMonitor.waInstances[instanceName].clearChat(data);
  }

  public async deleteChat({ instanceName }: InstanceDto, data: DeleteChatDto) {
    return await this.waMonitor.waInstances[instanceName].deleteChat(data);
  }

  public async fetchBlocklist({ instanceName }: InstanceDto) {
    return await this.waMonitor.waInstances[instanceName].fetchBlocklist();
  }

  public async fetchDisappearingDuration({ instanceName }: InstanceDto, data: FetchDisappearingDurationDto) {
    return await this.waMonitor.waInstances[instanceName].fetchDisappearingDuration(data);
  }

  public async fetchAccountReachoutTimelock({ instanceName }: InstanceDto) {
    return await this.waMonitor.waInstances[instanceName].fetchAccountReachoutTimelock();
  }

  public async fetchNewChatMessageCap({ instanceName }: InstanceDto) {
    return await this.waMonitor.waInstances[instanceName].fetchNewChatMessageCap();
  }

  public async requestPhoneNumber({ instanceName }: InstanceDto, data: PhoneNumberShareDto) {
    return await this.waMonitor.waInstances[instanceName].requestPhoneNumber(data);
  }

  public async sharePhoneNumber({ instanceName }: InstanceDto, data: PhoneNumberShareDto) {
    return await this.waMonitor.waInstances[instanceName].sharePhoneNumber(data);
  }
}
