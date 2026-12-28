import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  SerializeOptions,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  collectionListSchema,
  collectionSchema,
  createCollectionSchema,
  idParamSchema,
  updateCollectionSchema,
  type Collection,
  type CollectionList,
  type CreateCollectionInput,
  type UpdateCollectionInput,
} from '@travellist/shared';
import { CurrentUserId } from '../auth/current-user-id.decorator.js';
import { CollectionsService } from './collections.service.js';

@ApiTags('Collections')
@Controller('collections')
export class CollectionsController {
  constructor(private readonly collections: CollectionsService) {}

  @Get()
  @ApiOperation({ summary: '清單列表' })
  @ApiOkResponse({ standardSchema: collectionListSchema })
  @SerializeOptions({ schema: collectionListSchema })
  list(@CurrentUserId() userId: number): Promise<CollectionList> {
    return this.collections.list(userId);
  }

  @Post()
  @ApiOperation({ summary: '新增清單' })
  @ApiCreatedResponse({ standardSchema: collectionSchema })
  @SerializeOptions({ schema: collectionSchema })
  create(
    @CurrentUserId() userId: number,
    @Body({ schema: createCollectionSchema }) input: CreateCollectionInput,
  ): Promise<Collection> {
    return this.collections.create(userId, input);
  }

  @Patch(':id')
  @ApiOperation({ summary: '修改清單' })
  @ApiOkResponse({ standardSchema: collectionSchema })
  @SerializeOptions({ schema: collectionSchema })
  update(
    @CurrentUserId() userId: number,
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: updateCollectionSchema }) changes: UpdateCollectionInput,
  ): Promise<Collection> {
    return this.collections.update(userId, id, changes);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '刪除清單，地點會保留並變成未分類' })
  @ApiNoContentResponse()
  remove(
    @CurrentUserId() userId: number,
    @Param('id', { schema: idParamSchema }) id: number,
  ): Promise<void> {
    return this.collections.remove(userId, id);
  }
}
