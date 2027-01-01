/*
 * Copyright (C) Ascensio System SIA, 2009-2026
 *
 * This program is a free software product. You can redistribute it and/or
 * modify it under the terms of the GNU Affero General Public License (AGPL)
 * version 3 as published by the Free Software Foundation, together with the
 * additional terms provided in the LICENSE file.
 *
 * This program is distributed WITHOUT ANY WARRANTY; without even the implied
 * warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. For
 * details, see the GNU AGPL at: https://www.gnu.org/licenses/agpl-3.0.html
 *
 * You can contact Ascensio System SIA by email at info@onlyoffice.com
 * or by postal mail at 20A-6 Ernesta Birznieka-Upisha Street, Riga,
 * LV-1050, Latvia, European Union.
 *
 * The interactive user interfaces in modified versions of the Program
 * are required to display Appropriate Legal Notices in accordance with
 * Section 5 of the GNU AGPL version 3.
 *
 * No trademark rights are granted under this License.
 *
 * All non-code elements of the Product, including illustrations,
 * icon sets, and technical writing content, are licensed under the
 * Creative Commons Attribution-ShareAlike 4.0 International License:
 * https://creativecommons.org/licenses/by-sa/4.0/legalcode
 *
 * This license applies only to such non-code elements and does not
 * modify or replace the licensing terms applicable to the Program's
 * source code, which remains licensed under the GNU Affero General
 * Public License v3.
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */
/**
 *  ModifyStyle.js
 *
 *  Adds the "Modify style" item to the context menu of the styles gallery and opens the dialog.
 *
 */
define([
    'core'
], function () {
    'use strict';

    DE.Controllers.ModifyStyle = Backbone.Controller.extend(_.extend({
        models : [],
        collections : [],
        views : [],

        initialize: function() {
        },

        onLaunch: function() {
            Common.NotificationCenter.on('document:ready', _.bind(this.onDocumentReady, this));
        },

        onDocumentReady: function() {
            this.toolbarController = this.getApplication().getController('Toolbar');

            var toolbar = this.toolbarController.toolbar,
                menu = toolbar && toolbar.styleMenu;
            if (!menu || this.menuItem) return;

            this.api = this.toolbarController.api;
            this.menuItem = new Common.UI.MenuItem({
                caption: this.textModify
            }).on('click', _.bind(this.onModifyStyle, this));

            // The toolbar controller uses indexes of the items, so the new one is the last in the array,
            // but it's shown right after the "Update from selection"
            var item = this.menuItem,
                placeItem = function() {
                    $(item.el).insertAfter($(menu.items[0].el));
                };
            if (menu.rendered) {
                menu.addItem(item);
                placeItem();
            } else {
                menu.items.push(item);
                menu.on('render:after', placeItem);
            }

            // This is a menu of a single style if its first item is visible
            menu.on('show:before', function() {
                item.setVisible($(menu.items[0].el).css('display') !== 'none');
            });
        },

        getFontStore: function() {
            var store = new Common.Collections.Fonts();
            store.add(_.reject(this.toolbarController.toolbar.cmbFontName.store.toJSON(), function(font) {
                return !!font.cloneid;
            }));
            return store;
        },

        onModifyStyle: function(item) {
            // styleTitle is set by the toolbar controller
            var me = this,
                name = item.styleTitle,
                styleEditor = this.api.asc_GetStyleEditor(name);
            if (!styleEditor || !Common.Utils.checkComponentLoaded(DE.Views.ModifyStyleDialog) ||
                !Common.Utils.checkComponentLoaded(DE.Views.ParagraphSettingsAdvanced))
                return;

            (new DE.Views.ModifyStyleDialog({
                api: this.api,
                styleEditor: styleEditor,
                fontStore: this.getFontStore(),
                translationTable: this.getApplication().getController('Main').translationTable,
                handler: function(result, value) {
                    if (result === 'ok') {
                        var state = me.toolbarController._state;
                        if (state.prstyle === name)
                            state.prstyle = value.get_Name();
                        me.api.asc_ApplyStyleEditor(value);
                    }
                    Common.NotificationCenter.trigger('edit:complete', me.toolbarController.toolbar);
                }
            })).show();
        },

        textModify: 'Modify style'
    }, DE.Controllers.ModifyStyle || {}));
});
