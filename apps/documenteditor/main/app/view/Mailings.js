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
 *  Buttons of the 'Mailings' tab for the desktop application
 *
 */
define([
    'common/main/lib/component/BaseView'
], function () {
    'use strict';

    DE.enumLockMailings = {
        noList:     'mailings-no-list',
        noRecords:  'mailings-no-records',
        noPreview:  'mailings-no-preview',
        firstRecord: 'mailings-first-record',
        lastRecord: 'mailings-last-record'
    };

    DE.Views.Mailings = Common.UI.BaseView.extend(_.extend({
        template: _.template(
            '<div class="group" data-group-caption="<%- scope.textGroupStart %>">' +
                '<span class="btn-slot text x-huge" id="slot-btn-mailings-list"></span>' +
                '<span class="btn-slot text x-huge" id="slot-btn-mailings-recipients"></span>' +
            '</div>' +
            '<div class="separator long"></div>' +
            '<div class="group" data-group-caption="<%- scope.textGroupFields %>">' +
                '<span class="btn-slot text x-huge" id="slot-btn-mailings-field"></span>' +
                '<span class="btn-slot text x-huge" id="slot-btn-mailings-condition"></span>' +
            '</div>' +
            '<div class="separator long"></div>' +
            '<div class="group" data-group-caption="<%- scope.textGroupPreview %>">' +
                '<span class="btn-slot text x-huge" id="slot-btn-mailings-preview"></span>' +
            '</div>' +
            '<div class="group small" data-group-caption="<%- scope.textGroupPreview %>">' +
                '<div class="elset">' +
                    '<span class="btn-slot" id="slot-btn-mailings-first"></span>' +
                    '<span class="btn-slot" id="slot-btn-mailings-prev"></span>' +
                    '<span class="btn-slot margin-left-2" id="slot-field-mailings-record" style="width: 44px;"></span>' +
                    '<span class="btn-slot margin-left-2" id="slot-btn-mailings-next"></span>' +
                    '<span class="btn-slot" id="slot-btn-mailings-last"></span>' +
                '</div>' +
                '<div class="elset">' +
                    '<label class="btn-slot font-size-normal" id="slot-lbl-mailings-count" style="line-height: 20px; white-space: nowrap;"></label>' +
                '</div>' +
            '</div>' +
            '<div class="separator long"></div>' +
            '<div class="group" data-group-caption="<%- scope.textGroupFinish %>">' +
                '<span class="btn-slot text x-huge" id="slot-btn-mailings-merge"></span>' +
            '</div>'),

        initialize: function (options) {
            Common.UI.BaseView.prototype.initialize.call(this, options);

            var _set = Common.enumLock,
                _own = DE.enumLockMailings,
                editLock = [_set.previewReviewMode, _set.viewFormMode, _set.lostConnect, _set.docLockView, _set.docLockForms, _set.docLockComments, _set.viewMode],
                insertLock = editLock.concat([_set.paragraphLock, _set.headerLock, _set.richEditLock, _set.plainEditLock, _set.inEquation, _own.noList]),
                navLock = editLock.concat([_own.noRecords, _own.noPreview]);

            this.btnList = this.createBigButton('btn-mailmerge', this.capList, editLock, 'S');
            this.btnRecipients = this.createBigButton('btn-checkbox', this.capRecipients, editLock.concat([_own.noList]), 'R');
            this.btnField = this.createBigButton('btn-text-field', this.capField, insertLock, 'I', {
                menu: new Common.UI.Menu({
                    cls: 'shifted-right',
                    style: 'max-width: 400px;',
                    maxHeight: 400,
                    items: []
                })
            });
            this.btnCondition = this.createBigButton('btn-combo-box', this.capCondition, insertLock, 'U');
            this.btnPreview = this.createBigButton('btn-ic-reviewview', this.capPreview, editLock.concat([_own.noRecords]), 'P', {enableToggle: true});
            this.btnMerge = this.createBigButton('btn-combine', this.capMerge, editLock.concat([_own.noRecords]), 'F', {
                menu: new Common.UI.Menu({
                    items: [
                        {caption: this.mniAll, value: 'all'},
                        {caption: this.mniCurrent, value: 'current'},
                        {caption: this.mniRange, value: 'range'}
                    ]
                })
            });

            this.btnFirst = this.createSmallButton('btn-firstitem', navLock.concat([_own.firstRecord]), 'V');
            this.btnPrev = this.createSmallButton('btn-previtem', navLock.concat([_own.firstRecord]), 'B');
            this.btnNext = this.createSmallButton('btn-nextitem', navLock.concat([_own.lastRecord]), 'N');
            this.btnLast = this.createSmallButton('btn-lastitem', navLock.concat([_own.lastRecord]), 'L');
            this.txtRecord = new Common.UI.InputField({
                style: 'width: 44px;',
                allowBlank: true,
                validateOnChange: false,
                maskExp: /[0-9]/,
                value: '1',
                lock: navLock,
                ariaLabel: this.tipRecord,
                dataHint: '1',
                dataHintDirection: 'top',
                dataHintOffset: 'small'
            });
        },

        createBigButton: function (icon, caption, lock, key, options) {
            return new Common.UI.Button(_.extend({
                cls: 'btn-toolbar x-huge icon-top',
                iconCls: 'toolbar__icon ' + icon,
                caption: caption,
                lock: lock,
                dataHint: '1',
                dataHintDirection: 'bottom',
                dataHintOffset: 'small',
                dataHintTitle: key
            }, options));
        },

        createSmallButton: function (icon, lock, key) {
            return new Common.UI.Button({
                cls: 'btn-toolbar',
                iconCls: 'toolbar__icon ' + icon + ' icon-rtl',
                lock: lock,
                dataHint: '1',
                dataHintDirection: 'top',
                dataHintTitle: key
            });
        },

        render: function ($panel) {
            $panel.empty().append(this.template({scope: this}));
            this.btnList.render($panel.find('#slot-btn-mailings-list'));
            this.btnRecipients.render($panel.find('#slot-btn-mailings-recipients'));
            this.btnField.render($panel.find('#slot-btn-mailings-field'));
            this.btnCondition.render($panel.find('#slot-btn-mailings-condition'));
            this.btnPreview.render($panel.find('#slot-btn-mailings-preview'));
            this.btnFirst.render($panel.find('#slot-btn-mailings-first'));
            this.btnPrev.render($panel.find('#slot-btn-mailings-prev'));
            this.txtRecord.render($panel.find('#slot-field-mailings-record'));
            this.btnNext.render($panel.find('#slot-btn-mailings-next'));
            this.btnLast.render($panel.find('#slot-btn-mailings-last'));
            this.btnMerge.render($panel.find('#slot-btn-mailings-merge'));
            this.lblCount = $panel.find('#slot-lbl-mailings-count');

            this.btnList.updateHint(this.tipList);
            this.btnRecipients.updateHint(this.tipRecipients);
            this.btnField.updateHint(this.tipField);
            this.btnCondition.updateHint(this.tipCondition);
            this.btnPreview.updateHint(this.tipPreview);
            this.btnFirst.updateHint(this.tipFirst);
            this.btnPrev.updateHint(this.tipPrev);
            this.btnNext.updateHint(this.tipNext);
            this.btnLast.updateHint(this.tipLast);
            this.btnMerge.updateHint(this.tipMerge);
            this.setRecordsCount(0, 0);
            return this;
        },

        getButtons: function () {
            return [this.btnList, this.btnRecipients, this.btnField, this.btnCondition, this.btnPreview, this.btnFirst, this.btnPrev, this.txtRecord, this.btnNext, this.btnLast, this.btnMerge];
        },

        setRecordsCount: function (count, total) {
            this.lblCount.text(total ? this.textRecords.replace('%1', count === total ? count : count + ' / ' + total) : this.textNoRecords);
        },

        setFields: function (names, callback) {
            var menu = this.btnField.menu;
            menu.removeAll();
            _.each(names, function (name) {
                menu.addItem(new Common.UI.MenuItem({
                    caption: Common.Utils.String.htmlEncode(name),
                    value: name
                }).on('click', function (item) {
                    callback(item.value);
                }));
            });
        },

        textGroupStart: 'Start',
        textGroupFields: 'Fields',
        textGroupPreview: 'Preview',
        textGroupFinish: 'Finish',
        capList: 'Select List',
        capRecipients: 'Edit Recipients',
        capField: 'Insert Field',
        capCondition: 'If... Then',
        capPreview: 'Preview Results',
        capMerge: 'Finish & Merge',
        tipList: 'Select a list of recipients from an Excel or CSV file on this computer',
        tipRecipients: 'Filter and sort the list, exclude recipients',
        tipField: 'Insert a column of the list',
        tipCondition: 'Insert a text which depends on a column, for example Mr. or Mrs.',
        tipPreview: 'Show values of the list instead of the fields',
        tipFirst: 'First recipient',
        tipPrev: 'Previous recipient',
        tipNext: 'Next recipient',
        tipLast: 'Last recipient',
        tipRecord: 'Number of the recipient',
        tipMerge: 'Merge recipients to a new document',
        mniAll: 'All recipients',
        mniCurrent: 'Current recipient',
        mniRange: 'From... to...',
        textRecords: 'Recipients: %1',
        textNoRecords: 'No list selected'
    }, DE.Views.Mailings || {}));
});
