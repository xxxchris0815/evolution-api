import {
  AssignChatDto,
  AssignedChatsDto,
  ChatAssignmentDto,
  getCatalogDto,
  getCollectionsDto,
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
import { InstanceDto } from '@api/dto/instance.dto';
import { WAMonitoringService } from '@api/services/monitor.service';

export class BusinessController {
  constructor(private readonly waMonitor: WAMonitoringService) {}

  public async fetchCatalog({ instanceName }: InstanceDto, data: getCatalogDto) {
    return await this.waMonitor.waInstances[instanceName].fetchCatalog(instanceName, data);
  }

  public async fetchCollections({ instanceName }: InstanceDto, data: getCollectionsDto) {
    return await this.waMonitor.waInstances[instanceName].fetchCollections(instanceName, data);
  }

  public async addOrEditQuickReply({ instanceName }: InstanceDto, data: QuickReplyDto) {
    return await this.waMonitor.waInstances[instanceName].addOrEditQuickReply(data);
  }

  public async removeQuickReply({ instanceName }: InstanceDto, data: RemoveQuickReplyDto) {
    return await this.waMonitor.waInstances[instanceName].removeQuickReply(data);
  }

  public async getAgents({ instanceName }: InstanceDto) {
    return await this.waMonitor.waInstances[instanceName].getAgents();
  }

  public async assignChat({ instanceName }: InstanceDto, data: AssignChatDto) {
    return await this.waMonitor.waInstances[instanceName].assignChat(data);
  }

  public async unassignChat({ instanceName }: InstanceDto, data: UnassignChatDto) {
    return await this.waMonitor.waInstances[instanceName].unassignChat(data);
  }

  public async getChatAssignment({ instanceName }: InstanceDto, data: ChatAssignmentDto) {
    return await this.waMonitor.waInstances[instanceName].getChatAssignment(data);
  }

  public async getAssignedChats({ instanceName }: InstanceDto, data: AssignedChatsDto) {
    return await this.waMonitor.waInstances[instanceName].getAssignedChats(data);
  }

  public async productCreate({ instanceName }: InstanceDto, data: ProductCreateDto) {
    return await this.waMonitor.waInstances[instanceName].productCreate(data);
  }

  public async productUpdate({ instanceName }: InstanceDto, data: ProductUpdateDto) {
    return await this.waMonitor.waInstances[instanceName].productUpdate(data);
  }

  public async productDelete({ instanceName }: InstanceDto, data: ProductDeleteDto) {
    return await this.waMonitor.waInstances[instanceName].productDelete(data);
  }

  public async getOrderDetails({ instanceName }: InstanceDto, data: OrderDetailsDto) {
    return await this.waMonitor.waInstances[instanceName].getOrderDetails(data);
  }

  public async updateBussinesProfile({ instanceName }: InstanceDto, data: UpdateBussinesProfileDto) {
    return await this.waMonitor.waInstances[instanceName].updateBussinesProfile(data);
  }

  public async updateCoverPhoto({ instanceName }: InstanceDto, data: UpdateCoverPhotoDto) {
    return await this.waMonitor.waInstances[instanceName].updateCoverPhoto(data);
  }

  public async removeCoverPhoto({ instanceName }: InstanceDto, data: RemoveCoverPhotoDto) {
    return await this.waMonitor.waInstances[instanceName].removeCoverPhoto(data);
  }
}
