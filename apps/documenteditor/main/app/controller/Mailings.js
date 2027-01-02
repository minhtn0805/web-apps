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
 *  Mailings.js
 *
 *  Mail merge in the desktop application without a server. The tab is created by the toolbar controller and is hidden there,
 *  because the usual mail merge tools need a server. This controller fills the tab and shows it.
 *
 */
define([
    'core',
    'documenteditor/main/app/view/Mailings'
], function () {
    'use strict';

    DE.Controllers.Mailings = Backbone.Controller.extend(_.extend({
        models : [],
        collections : [],
        views : [],

        initialize: function() {
        },

        onLaunch: function() {
            Common.NotificationCenter.on('document:ready', _.bind(this.onDocumentReady, this));
        },

        onDocumentReady: function() {
            if (this.view) return;

            var toolbarController = this.getApplication().getController('Toolbar'),
                toolbar = toolbarController.toolbar,
                mode = toolbar && toolbar.mode,
                api = toolbarController.api,
                $panel = toolbar && toolbar.$el.find('#mailings-panel');
            if (!mode || !mode.isEdit || !mode.canLicense || !mode.isDesktopApp || !mode.isOffline || mode.isPDFForm ||
                !api || !api.asc_MailMergeToNewDocument || !$panel.length || !Common.UI.LayoutManager.isElementVisible('toolbar-mailings'))
                return;

            // The result of a merge isn't saved yet
            api.asc_CheckMailMergeResult();

            this.api = api;
            this.toolbar = toolbar;
            this.names = [];
            this.count = 0;
            this.current = 0;
            this.isPreview = false;

            this.view = new DE.Views.Mailings();
            this.view.render($panel);
            this.view.btnList.on('click', _.bind(this.onSelectList, this));
            this.view.btnRecipients.on('click', _.bind(this.onEditRecipients, this));
            this.view.btnCondition.on('click', _.bind(this.onInsertCondition, this));
            this.view.btnPreview.on('click', _.bind(this.onPreview, this));
            this.view.btnFirst.on('click', _.bind(function() { this.showRecord(0); }, this));
            this.view.btnPrev.on('click', _.bind(function() { this.showRecord(this.current - 1); }, this));
            this.view.btnNext.on('click', _.bind(function() { this.showRecord(this.current + 1); }, this));
            this.view.btnLast.on('click', _.bind(function() { this.showRecord(this.count - 1); }, this));
            this.view.txtRecord.on('changed:after', _.bind(this.onRecordChange, this));
            this.view.btnMerge.menu.on('item:click', _.bind(this.onMerge, this));

            // The state of the other buttons is set when they are created
            var view = this.view,
                buttons = view.getButtons();
            _.each(toolbar.btnMailRecepients ? toolbar.btnMailRecepients.keepState : [], function(cause) {
                Common.Utils.lockControls(cause, true, {array: buttons});
            });
            Array.prototype.push.apply(toolbar.lockControls, buttons);
            this.updateState();

            api.asc_registerCallback('asc_onStartMailMerge', _.bind(this.onStartMailMerge, this));
            api.asc_registerCallback('asc_onPreviewMailMergeResult', _.bind(this.onPreviewResult, this));
            api.asc_registerCallback('asc_onEndPreviewMailMergeResult', _.bind(this.onEndPreview, this));
            api.asc_registerCallback('asc_onMailMergeSelectSheet', _.bind(this.onSelectSheet, this));
            api.asc_registerCallback('asc_onMailMergeLoadError', _.bind(this.onLoadError, this));
            api.asc_registerCallback('asc_onMailMergeRecipientsChanged', _.bind(this.onRecipientsChanged, this));
            api.asc_registerCallback('asc_onMailMergeEmpty', _.bind(this.onMergeEmpty, this));
            api.asc_registerCallback('asc_onMailMergeLinkLost', _.bind(this.onLinkLost, this));

            // Numbers and dates of the list have the same format as in a spreadsheet
            if (/^vi/i.test(Common.Locale.getCurrentLanguage() || '') || /vn$/i.test(mode.location || mode.region || ''))
                api.asc_SetMailMergeLanguage(0x042A);

            toolbar.setVisible('mailings', true);
            this.restoreList();
        },

        // The list of the last session
        restoreList: function() {
            var link = this.api.asc_GetMailMergeLink();
            if (!link) return;

            if (link.isNetwork)
                this.askList(this.textNetworkList, link.fileName, this.api.asc_RestoreMailMerge);
            else
                this.api.asc_RestoreMailMerge();
        },

        onLinkLost: function(fileName) {
            this.askList(this.textLostList, fileName, this.api.asc_StartMailMerge);
        },

        askList: function(msg, fileName, callback) {
            var me = this;
            Common.UI.warning({
                width: 450,
                msg: msg.replace('%1', function() { return Common.Utils.String.htmlEncode(fileName); }),
                buttons: ['yes', 'no'],
                primary: 'yes',
                callback: function(button) {
                    button === 'yes' ? _.defer(function() { callback.call(me.api); }) : me.endEdit();
                }
            });
        },

        updateState: function() {
            var lock = DE.enumLockMailings,
                options = {array: this.view.getButtons()};
            Common.Utils.lockControls(lock.noList, !this.names.length, options);
            Common.Utils.lockControls(lock.noRecords, !this.count, options);
            Common.Utils.lockControls(lock.noPreview, !this.isPreview, options);
            Common.Utils.lockControls(lock.firstRecord, this.current <= 0, options);
            Common.Utils.lockControls(lock.lastRecord, this.current >= this.count - 1, options);
            this.view.btnPreview.toggle(this.isPreview, true);
            this.view.txtRecord.setValue(this.count ? this.current + 1 : '');
        },

        endEdit: function() {
            Common.NotificationCenter.trigger('edit:complete', this.toolbar);
        },

        onSelectList: function() {
            this.api.asc_StartMailMerge();
        },

        onSelectSheet: function(names, callback) {
            var me = this;
            if (!Common.Utils.checkComponentLoaded(DE.Views.MailingsSheetDialog)) {
                callback(0);
                return;
            }
            (new DE.Views.MailingsSheetDialog({
                names: names,
                handler: function(result, index) {
                    result === 'ok' && callback(index);
                    me.endEdit();
                }
            })).show();
        },

        onLoadError: function() {
            Common.UI.warning({
                msg: this.errorLoad,
                callback: _.bind(this.endEdit, this)
            });
        },

        onStartMailMerge: function() {
            this.names = this.api.asc_GetMailMergeFieldsNameList() || [];
            this.count = this.api.asc_GetReceptionsCount();
            this.current = 0;
            this.isPreview = false;
            this.view.setRecordsCount(this.count, this.api.asc_GetMailMergeTotalCount());
            this.view.setFields(this.names, _.bind(this.onInsertField, this));
            this.updateState();
            this.endEdit();
        },

        onEditRecipients: function() {
            if (!Common.Utils.checkComponentLoaded(DE.Views.MailingsRecipientsDialog)) return;

            var me = this;
            (new DE.Views.MailingsRecipientsDialog({
                recipients: this.api.asc_GetMailMergeRecipients(),
                select: _.bind(this.api.asc_SelectMailMergeRecipients, this.api),
                handler: function(result, value) {
                    if (result === 'ok') {
                        me.endPreview();
                        me.api.asc_SetMailMergeRecipients(value);
                    }
                    me.endEdit();
                }
            })).show();
        },

        onRecipientsChanged: function(count) {
            Common.UI.warning({
                width: 450,
                msg: this.warnRecipientsChanged.replace('%1', count),
                callback: _.bind(this.endEdit, this)
            });
        },

        onMergeEmpty: function() {
            Common.UI.warning({
                msg: this.warnEmpty,
                callback: _.bind(this.endEdit, this)
            });
        },

        onInsertField: function(name) {
            this.endPreview();
            this.api.asc_AddMailMergeField(name);
            this.endEdit();
        },

        onInsertCondition: function() {
            if (!Common.Utils.checkComponentLoaded(DE.Views.MailingsConditionDialog)) return;

            var me = this;
            (new DE.Views.MailingsConditionDialog({
                names: this.names,
                getValues: _.bind(this.api.asc_GetMailMergeFieldValues, this.api),
                handler: function(result, value) {
                    if (result === 'ok') {
                        me.endPreview();
                        me.api.asc_AddMailMergeCondition(value.name, value.operator, value.value, value.textTrue, value.textFalse);
                    }
                    me.endEdit();
                }
            })).show();
        },

        onPreview: function() {
            if (this.isPreview)
                this.endPreview();
            else
                this.api.asc_PreviewMailMergeResult(this.current);
            this.endEdit();
        },

        endPreview: function() {
            this.isPreview && this.api.asc_EndPreviewMailMergeResult();
        },

        showRecord: function(index) {
            this.api.asc_PreviewMailMergeResult(Math.max(0, Math.min(index, this.count - 1)));
            this.endEdit();
        },

        onRecordChange: function(input, newValue) {
            var index = parseInt(newValue);
            if (isNaN(index))
                this.updateState();
            else if (index - 1 !== this.current)
                this.showRecord(index - 1);
        },

        onPreviewResult: function(index) {
            this.current = index;
            this.isPreview = true;
            this.updateState();
        },

        onEndPreview: function() {
            this.isPreview = false;
            this.updateState();
        },

        onMerge: function(menu, item) {
            var me = this;
            if (item.value === 'current') {
                this.merge(this.current, this.current);
            } else if (item.value === 'all') {
                this.merge(0, this.count - 1);
            } else if (Common.Utils.checkComponentLoaded(DE.Views.MailingsRangeDialog)) {
                (new DE.Views.MailingsRangeDialog({
                    count: this.count,
                    handler: function(result, value) {
                        if (result === 'ok')
                            _.defer(function() { me.merge(value.from - 1, value.to - 1); });
                        else
                            me.endEdit();
                    }
                })).show();
            }
        },

        merge: function(from, to) {
            var me = this,
                start = function() {
                    me.api.asc_MailMergeToNewDocument(from, to, me.textFileName + '.docx');
                };

            this.endPreview();
            var unknown = this.api.asc_GetUnknownMailMergeFields();
            if (!unknown.length) {
                start();
                return;
            }
            Common.UI.warning({
                width: 450,
                msg: this.warnUnknownFields.replace('%1', _.map(unknown, function(name) {
                    return '«' + Common.Utils.String.htmlEncode(name) + '»';
                }).join(', ')),
                buttons: ['yes', 'no'],
                primary: 'yes',
                callback: function(button) {
                    button === 'yes' ? _.defer(start) : me.endEdit();
                }
            });
        },

        errorLoad: 'The list can\'t be read. Check that the file isn\'t protected with a password, and its first row has names of columns.',
        warnUnknownFields: 'The list has no columns for these fields: %1.<br>They will be left as is. Do you want to continue?',
        warnEmpty: 'There are no letters to merge: all the recipients are skipped by the conditions of the document.',
        warnRecipientsChanged: 'The list of recipients has been changed. Excluded rows which aren\'t found anymore: %1. Check the recipients before the merge.',
        textFileName: 'Merged letters',
        textLostList: 'The list of recipients "%1" of this document isn\'t found. Do you want to select it again?',
        textNetworkList: 'The list of recipients "%1" of this document is on a network. Do you want to open it?'
    }, DE.Controllers.Mailings || {}));
});
