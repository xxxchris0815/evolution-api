import { InstanceDto } from '@api/dto/instance.dto';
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
import { WAMonitoringService } from '@api/services/monitor.service';
import { assertPublicMediaUrl } from '@utils/outboundAddress';

export class NewsletterController {
  constructor(private readonly waMonitor: WAMonitoringService) {}

  public async create({ instanceName }: InstanceDto, data: NewsletterCreateDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterCreate(data);
  }

  public async update({ instanceName }: InstanceDto, data: NewsletterUpdateDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterUpdate(data);
  }

  public async subscribers({ instanceName }: InstanceDto, data: NewsletterJidDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterSubscribers(data);
  }

  public async metadata({ instanceName }: InstanceDto, data: NewsletterMetadataDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterMetadata(data);
  }

  public async follow({ instanceName }: InstanceDto, data: NewsletterJidDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterFollow(data);
  }

  public async unfollow({ instanceName }: InstanceDto, data: NewsletterJidDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterUnfollow(data);
  }

  public async mute({ instanceName }: InstanceDto, data: NewsletterJidDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterMute(data);
  }

  public async unmute({ instanceName }: InstanceDto, data: NewsletterJidDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterUnmute(data);
  }

  public async updateName({ instanceName }: InstanceDto, data: NewsletterUpdateNameDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterUpdateName(data);
  }

  public async updateDescription({ instanceName }: InstanceDto, data: NewsletterUpdateDescriptionDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterUpdateDescription(data);
  }

  public async updatePicture({ instanceName }: InstanceDto, data: NewsletterUpdatePictureDto) {
    await assertPublicMediaUrl(data.picture);
    return await this.waMonitor.waInstances[instanceName].newsletterUpdatePicture(data);
  }

  public async removePicture({ instanceName }: InstanceDto, data: NewsletterJidDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterRemovePicture(data);
  }

  public async reactMessage({ instanceName }: InstanceDto, data: NewsletterReactMessageDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterReactMessage(data);
  }

  public async fetchMessages({ instanceName }: InstanceDto, data: NewsletterFetchMessagesDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterFetchMessages(data);
  }

  public async subscribeUpdates({ instanceName }: InstanceDto, data: NewsletterJidDto) {
    return await this.waMonitor.waInstances[instanceName].subscribeNewsletterUpdates(data);
  }

  public async adminCount({ instanceName }: InstanceDto, data: NewsletterJidDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterAdminCount(data);
  }

  public async changeOwner({ instanceName }: InstanceDto, data: NewsletterChangeOwnerDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterChangeOwner(data);
  }

  public async demote({ instanceName }: InstanceDto, data: NewsletterDemoteDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterDemote(data);
  }

  public async remove({ instanceName }: InstanceDto, data: NewsletterJidDto) {
    return await this.waMonitor.waInstances[instanceName].newsletterDelete(data);
  }
}
