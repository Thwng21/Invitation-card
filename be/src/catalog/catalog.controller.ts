import { Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { CurrentUser, Public, type AuthUser } from '../core/auth/auth.decorators.js';
import { idParam, listTemplatesQuerySchema, slugParam, type ListTemplatesQuery } from './catalog.schemas.js';
import { CatalogService } from './catalog.service.js';

@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Public()
  @Get('categories')
  categories() {
    return this.catalog.listCategories();
  }

  @Public()
  @Get('categories/:slug')
  category(@Param('slug', { schema: slugParam }) slug: string) {
    return this.catalog.getCategory(slug);
  }

  @Public()
  @Get('templates')
  templates(@Query({ schema: listTemplatesQuerySchema }) query: ListTemplatesQuery, @CurrentUser() user?: AuthUser) {
    return this.catalog.listTemplates(query, user?.id);
  }

  @Public()
  @Get('templates/:slug')
  template(@Param('slug', { schema: slugParam }) slug: string, @CurrentUser() user?: AuthUser) {
    return this.catalog.getTemplate(slug, user?.id);
  }

  @Get('favorites')
  favorites(@CurrentUser() user: AuthUser) {
    return this.catalog.listFavorites(user.id);
  }

  /** Ids only: lets cached public pages mark hearts for the signed-in visitor. */
  @Get('favorites/ids')
  async favoriteIds(@CurrentUser() user: AuthUser) {
    return this.catalog.allFavoriteIds(user.id);
  }

  @Post('favorites/:templateId')
  @HttpCode(200)
  addFavorite(@CurrentUser() user: AuthUser, @Param('templateId', { schema: idParam }) templateId: string) {
    return this.catalog.addFavorite(user.id, templateId);
  }

  @Delete('favorites/:templateId')
  removeFavorite(@CurrentUser() user: AuthUser, @Param('templateId', { schema: idParam }) templateId: string) {
    return this.catalog.removeFavorite(user.id, templateId);
  }
}
