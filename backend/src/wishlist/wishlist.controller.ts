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
  Query,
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
  createWishlistItemSchema,
  idParamSchema,
  updateWishlistItemSchema,
  wishlistItemSchema,
  wishlistPageSchema,
  wishlistQuerySchema,
  type CreateWishlistItemInput,
  type UpdateWishlistItemInput,
  type WishlistItem,
  type WishlistPage,
  type WishlistQuery,
} from '@travellist/shared';
import { CurrentUserId } from '../auth/current-user-id.decorator.js';
import { WishlistService } from './wishlist.service.js';

@ApiTags('Wishlist')
@Controller('wishlist')
export class WishlistController {
  constructor(private readonly wishlist: WishlistService) {}

  @Get()
  @ApiOperation({ summary: '地點列表：搜尋、篩選、排序、分頁' })
  @ApiOkResponse({ standardSchema: wishlistPageSchema })
  @SerializeOptions({ schema: wishlistPageSchema })
  list(
    @CurrentUserId() userId: number,
    @Query({ schema: wishlistQuerySchema }) query: WishlistQuery,
  ): Promise<WishlistPage> {
    return this.wishlist.list(userId, query);
  }

  @Post()
  @ApiOperation({ summary: '新增地點' })
  @ApiCreatedResponse({ standardSchema: wishlistItemSchema })
  @SerializeOptions({ schema: wishlistItemSchema })
  create(
    @CurrentUserId() userId: number,
    @Body({ schema: createWishlistItemSchema }) input: CreateWishlistItemInput,
  ): Promise<WishlistItem> {
    return this.wishlist.create(userId, input);
  }

  @Get(':id')
  @ApiOperation({ summary: '地點詳情' })
  @ApiOkResponse({ standardSchema: wishlistItemSchema })
  @SerializeOptions({ schema: wishlistItemSchema })
  get(
    @CurrentUserId() userId: number,
    @Param('id', { schema: idParamSchema }) id: number,
  ): Promise<WishlistItem> {
    return this.wishlist.get(userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: '修改地點，只需傳要改的欄位' })
  @ApiOkResponse({ standardSchema: wishlistItemSchema })
  @SerializeOptions({ schema: wishlistItemSchema })
  update(
    @CurrentUserId() userId: number,
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: updateWishlistItemSchema }) changes: UpdateWishlistItemInput,
  ): Promise<WishlistItem> {
    return this.wishlist.update(userId, id, changes);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: '刪除地點' })
  @ApiNoContentResponse()
  remove(
    @CurrentUserId() userId: number,
    @Param('id', { schema: idParamSchema }) id: number,
  ): Promise<void> {
    return this.wishlist.remove(userId, id);
  }
}
