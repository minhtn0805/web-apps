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
 *  MailingsDialogs.js
 *
 *  Dialogs of the 'Mailings' tab: a sheet of a list, a condition and a range of recipients
 *
 */
define([], function () {
    'use strict';

    var createCombo = function ($el, data, value) {
        var combo = new Common.UI.ComboBox({
            el: $el,
            cls: 'input-group-nr',
            style: 'width: 100%;',
            menuStyle: 'min-width: 100%; max-height: 220px;',
            editable: false,
            takeFocusOnClose: true,
            data: data
        });
        combo.setValue(value);
        return combo;
    };

    var removeDiacritics = function (text) {
        return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    };

    // The base of the dialogs: options.handler(result, value)
    var BaseDialog = Common.UI.Window.extend({
        options: {
            header: true,
            style: 'min-width: 230px;',
            cls: 'modal-dlg',
            buttons: ['ok', 'cancel']
        },

        initialize: function (options) {
            _.extend(this.options, options || {});
            this.options.tpl = _.template('<div class="box">' + this.getContent() + '</div>')(this.options);
            Common.UI.Window.prototype.initialize.call(this, this.options);
        },

        render: function () {
            Common.UI.Window.prototype.render.call(this);
            this.createControls(this.getChild());
            this.getChild().find('.dlg-btn').on('click', _.bind(function (event) {
                this._handleInput(event.currentTarget.attributes['result'].value);
            }, this));
        },

        getFocusedComponents: function () {
            return this.controls.concat(this.getFooterButtons());
        },

        getDefaultFocusableComponent: function () {
            return this.controls[0];
        },

        onPrimary: function () {
            this._handleInput('ok');
            return false;
        },

        _handleInput: function (state) {
            if (state === 'ok' && !this.isValid()) return;

            this.options.handler && this.options.handler.call(this, state, state === 'ok' ? this.getSettings() : undefined);
            this.close();
        },

        isValid: function () {
            return true;
        }
    });

    DE.Views.MailingsSheetDialog = BaseDialog.extend(_.extend({
        initialize: function (options) {
            BaseDialog.prototype.initialize.call(this, _.extend({title: this.textTitle, width: 300}, options));
        },

        getContent: function () {
            return '<div class="input-row"><label>' + this.textSheet + '</label></div>' +
                   '<div id="mailings-dlg-sheet" style="margin-bottom: 10px;"></div>';
        },

        createControls: function ($window) {
            this.cmbSheet = createCombo($window.find('#mailings-dlg-sheet'), _.map(this.options.names, function (name, index) {
                return {displayValue: name, value: index};
            }), 0);
            this.controls = [this.cmbSheet];
        },

        getSettings: function () {
            return this.cmbSheet.getValue();
        },

        textTitle: 'Select Sheet',
        textSheet: 'Sheet with the list of recipients'
    }, DE.Views.MailingsSheetDialog || {}));

    DE.Views.MailingsConditionDialog = BaseDialog.extend(_.extend({
        initialize: function (options) {
            BaseDialog.prototype.initialize.call(this, _.extend({title: this.textTitle, width: 420}, options));
        },

        getContent: function () {
            return '<div class="input-row"><label>' + this.textIf + '</label></div>' +
                '<div style="display: flex; margin-bottom: 10px;">' +
                    '<div id="mailings-dlg-field" style="flex: 1 1 0; min-width: 0;"></div>' +
                    '<div id="mailings-dlg-operator" style="width: 130px; margin: 0 6px;"></div>' +
                    '<div id="mailings-dlg-value" style="flex: 1 1 0; min-width: 0;"></div>' +
                '</div>' +
                '<div class="input-row"><label>' + this.textThen + '</label></div>' +
                '<div id="mailings-dlg-then" class="input-row" style="margin-bottom: 10px;"></div>' +
                '<div class="input-row"><label>' + this.textElse + '</label></div>' +
                '<div id="mailings-dlg-else" class="input-row" style="margin-bottom: 10px;"></div>';
        },

        createControls: function ($window) {
            var createInput = function (id, label, value) {
                return new Common.UI.InputField({
                    el: $window.find(id),
                    allowBlank: true,
                    validateOnBlur: false,
                    style: 'width: 100%;',
                    ariaLabel: label,
                    value: value
                });
            };

            // The most frequent condition is a form of address
            var names = this.options.names,
                gender = _.find(names, function (name) {
                    // 'Giới tính', 'GioiTinh', 'gioi_tinh'
                    return /gioi[\s_-]*tinh|^(gioi|phai|sex)$|gender/i.test(removeDiacritics(name));
                });
            this.cmbField = createCombo($window.find('#mailings-dlg-field'), _.map(names, function (name) {
                return {displayValue: name, value: name};
            }), gender || names[0]);
            this.cmbOperator = createCombo($window.find('#mailings-dlg-operator'), [
                {displayValue: this.textEqual, value: '='},
                {displayValue: this.textNotEqual, value: '<>'},
                {displayValue: this.textLess, value: '<'},
                {displayValue: this.textGreater, value: '>'},
                {displayValue: this.textLessEqual, value: '<='},
                {displayValue: this.textGreaterEqual, value: '>='}
            ], '=');
            this.txtValue = createInput('#mailings-dlg-value', this.textValue, gender ? this.getMaleValue(gender) : '');
            this.txtThen = createInput('#mailings-dlg-then', this.textThen, gender ? this.textMr : '');
            this.txtElse = createInput('#mailings-dlg-else', this.textElse, gender ? this.textMrs : '');
            this.controls = [this.cmbField, this.cmbOperator, this.txtValue, this.txtThen, this.txtElse];
        },

        // The list can be in another language than the interface
        getMaleValue: function (name) {
            var values = this.options.getValues(name),
                find = function (regexp) {
                    return _.find(values, function (value) {
                        return regexp.test(removeDiacritics(value));
                    });
                };
            return find(/^(nam|trai|ong|male|man|m|mr\.?)$/i) || find(/^(nu|gai|ba)$/i) && 'Nam' || find(/^(female|woman)$/i) && 'Male' ||
                find(/^f$/i) && 'M' || this.textMale;
        },

        getSettings: function () {
            return {
                name: this.cmbField.getValue(),
                operator: this.cmbOperator.getValue(),
                value: this.txtValue.getValue(),
                textTrue: this.txtThen.getValue(),
                textFalse: this.txtElse.getValue()
            };
        },

        textTitle: 'Insert Condition',
        textIf: 'If',
        textThen: 'Insert this text',
        textElse: 'Otherwise insert this text',
        textValue: 'Value',
        textEqual: 'equal to',
        textNotEqual: 'not equal to',
        textLess: 'less than',
        textGreater: 'greater than',
        textLessEqual: 'less than or equal',
        textGreaterEqual: 'greater than or equal',
        textMale: 'Male',
        textMr: 'Mr.',
        textMrs: 'Mrs.'
    }, DE.Views.MailingsConditionDialog || {}));

    DE.Views.MailingsRangeDialog = BaseDialog.extend(_.extend({
        initialize: function (options) {
            BaseDialog.prototype.initialize.call(this, _.extend({title: this.textTitle, width: 260}, options));
        },

        getContent: function () {
            return '<div style="display: flex; align-items: center; margin-bottom: 10px;">' +
                '<label>' + this.textFrom + '</label><div id="mailings-dlg-from" style="margin: 0 8px;"></div>' +
                '<label>' + this.textTo + '</label><div id="mailings-dlg-to" style="margin: 0 8px;"></div></div>';
        },

        createControls: function ($window) {
            var createSpinner = _.bind(function (id, value) {
                return new Common.UI.MetricSpinner({
                    el: $window.find(id),
                    step: 1,
                    width: 64,
                    defaultUnit: '',
                    value: value,
                    minValue: 1,
                    maxValue: this.options.count
                });
            }, this);
            this.spnFrom = createSpinner('#mailings-dlg-from', 1);
            this.spnTo = createSpinner('#mailings-dlg-to', this.options.count);
            this.controls = [this.spnFrom, this.spnTo];
        },

        isValid: function () {
            if (this.spnFrom.getNumberValue() <= this.spnTo.getNumberValue()) return true;

            this.spnTo.setValue(this.spnFrom.getNumberValue());
            return false;
        },

        getSettings: function () {
            return {from: this.spnFrom.getNumberValue(), to: this.spnTo.getNumberValue()};
        },

        textTitle: 'Merge Recipients',
        textFrom: 'From',
        textTo: 'to'
    }, DE.Views.MailingsRangeDialog || {}));
});
