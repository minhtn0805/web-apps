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
 *  Dialogs of the 'Mailings' tab: a sheet of a list, recipients, a condition and a range of recipients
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

    // options.recipients - see asc_GetMailMergeRecipients, options.select(settings) returns indexes of the filtered and sorted rows
    DE.Views.MailingsRecipientsDialog = BaseDialog.extend(_.extend({
        ROW_HEIGHT: 24,
        CONDITIONS: 2,

        initialize: function (options) {
            BaseDialog.prototype.initialize.call(this, _.extend({title: this.textTitle, width: 660}, options));
        },

        getContent: function () {
            var border = '1px solid var(--border-regular-control, #c0c0c0)',
                content = '<div class="input-row"><label>' + this.textFilter + '</label></div>';
            for (var i = 1; i <= this.CONDITIONS; i++) {
                content += '<div style="display: flex; margin-bottom: 6px;">' +
                    '<div style="width: 76px; margin-right: 6px;"><div id="mailings-dlg-filter-join' + i + '"></div></div>' +
                    '<div id="mailings-dlg-filter-field' + i + '" style="flex: 1 1 0; min-width: 0;"></div>' +
                    '<div id="mailings-dlg-filter-operator' + i + '" style="width: 160px; margin: 0 6px;"></div>' +
                    '<div id="mailings-dlg-filter-value' + i + '" style="flex: 1 1 0; min-width: 0;"></div>' +
                '</div>';
            }
            return content +
                '<div class="input-row" style="margin-top: 10px;"><label>' + this.textRecipients + '</label></div>' +
                '<div id="mailings-dlg-recipients" tabindex="0" role="grid" style="height: 290px; overflow: auto; border: ' + border + '; outline-offset: -1px;">' +
                    '<table style="border-collapse: separate; border-spacing: 0; min-width: 100%;"><thead></thead><tbody></tbody></table>' +
                '</div>' +
                '<div style="margin: 6px 0 10px;"><label id="mailings-dlg-count"></label></div>';
        },

        createControls: function ($window) {
            var me = this,
                recipients = this.options.recipients,
                fields = [{displayValue: this.textNoFilter, value: -1}].concat(_.map(recipients.names, function (name, index) {
                    return {displayValue: name, value: index};
                })),
                operators = [
                    {displayValue: this.textEqual, value: '='},
                    {displayValue: this.textNotEqual, value: '<>'},
                    {displayValue: this.textContains, value: 'contains'},
                    {displayValue: this.textNotContains, value: 'notContains'},
                    {displayValue: this.textLess, value: '<'},
                    {displayValue: this.textGreater, value: '>'},
                    {displayValue: this.textLessEqual, value: '<='},
                    {displayValue: this.textGreaterEqual, value: '>='},
                    {displayValue: this.textEmpty, value: 'empty'},
                    {displayValue: this.textNotEmpty, value: 'notEmpty'}
                ],
                update = _.bind(this.updateRows, this);

            this.sort = recipients.sort;
            this.excluded = {};
            _.each(recipients.excluded, function (index) {
                me.excluded[index] = true;
            });
            this.current = 0;
            this.controls = [];
            this.filters = [];
            for (var i = 1; i <= this.CONDITIONS; i++) {
                var condition = recipients.conditions[i - 1],
                    field = condition ? _.indexOf(recipients.names, condition.name) : -1,
                    filter = {};
                if (i > 1) {
                    this.cmbJoin = createCombo($window.find('#mailings-dlg-filter-join' + i), [
                        {displayValue: this.textAnd, value: false},
                        {displayValue: this.textOr, value: true}
                    ], recipients.isAny);
                    this.cmbJoin.on('selected', update);
                    this.controls.push(this.cmbJoin);
                }
                filter.cmbField = createCombo($window.find('#mailings-dlg-filter-field' + i), fields, field);
                filter.cmbOperator = createCombo($window.find('#mailings-dlg-filter-operator' + i), operators, condition ? condition.operator : '=');
                filter.txtValue = new Common.UI.InputField({
                    el: $window.find('#mailings-dlg-filter-value' + i),
                    allowBlank: true,
                    validateOnBlur: false,
                    // Without it getValue() returns the old text until the field loses the focus
                    validateOnChange: true,
                    style: 'width: 100%;',
                    ariaLabel: this.textValue,
                    value: condition ? condition.value : ''
                });
                filter.cmbField.on('selected', update);
                filter.cmbOperator.on('selected', update);
                filter.txtValue.on('changing', update);
                // A text can be set without the 'input' event. Don't render the list again if nothing is changed,
                // or a click on a row is lost when the field loses the focus
                filter.txtValue.on('changed:after', function (input, newValue, oldValue) {
                    newValue !== oldValue && update();
                });
                this.filters.push(filter);
                this.controls.push(filter.cmbField, filter.cmbOperator, filter.txtValue);
            }

            this.$list = $window.find('#mailings-dlg-recipients');
            this.$head = this.$list.find('thead');
            this.$body = this.$list.find('tbody');
            this.$count = $window.find('#mailings-dlg-count');
            this.$list.on('scroll', _.bind(this.renderRows, this))
                .on('keydown', _.bind(this.onListKeyDown, this))
                .on('click', 'th[data-column]', function () {
                    me.onSort(recipients.names[$(this).attr('data-column')]);
                })
                .on('click', 'th:not([data-column])', _.bind(this.toggleAll, this))
                .on('click', 'tbody tr[data-pos]', function () {
                    me.current = +$(this).attr('data-pos');
                    me.toggleRow(me.current);
                });
            this.updateRows();
        },

        getFocusedComponents: function () {
            return this.controls.concat([{cmp: this.$list, selector: '#mailings-dlg-recipients'}], this.getFooterButtons());
        },

        getConditions: function () {
            var names = this.options.recipients.names;
            return _.map(_.filter(this.filters, function (filter) {
                var operator = filter.cmbOperator.getValue();
                // A condition without a value isn't typed yet
                return filter.cmbField.getValue() !== -1 && (operator === 'empty' || operator === 'notEmpty' || filter.txtValue.getValue().trim());
            }), function (filter) {
                return {name: names[filter.cmbField.getValue()], operator: filter.cmbOperator.getValue(), value: filter.txtValue.getValue().trim()};
            });
        },

        getSettings: function () {
            return {
                conditions: this.getConditions(),
                isAny: this.cmbJoin.getValue(),
                sort: this.sort,
                excluded: _.map(_.keys(this.excluded), Number)
            };
        },

        updateRows: function () {
            _.each(this.filters, function (filter) {
                var operator = filter.cmbOperator.getValue(),
                    isOff = filter.cmbField.getValue() === -1;
                filter.cmbOperator.setDisabled(isOff);
                filter.txtValue.setDisabled(isOff || operator === 'empty' || operator === 'notEmpty');
            });
            this.cmbJoin.setDisabled(_.some(this.filters, function (filter) {
                return filter.cmbField.getValue() === -1;
            }));

            this.rows = this.options.select(this.getSettings());
            this.current = Math.max(0, Math.min(this.current, this.rows.length - 1));
            this.renderHead();
            this.renderRows();
        },

        getCheckBox: function (state) {
            return '<input type="checkbox" tabindex="-1" style="pointer-events: none; margin: 0; vertical-align: middle;"' + (state ? ' checked' : '') + '>';
        },

        getSelectedCount: function () {
            return _.filter(this.rows, function (index) {
                return !this.excluded[index];
            }, this).length;
        },

        renderHead: function () {
            var style = 'position: sticky; top: 0; z-index: 1; height: ' + this.ROW_HEIGHT + 'px; padding: 0 8px; text-align: left; white-space: nowrap; cursor: pointer; ' +
                    'background: var(--background-toolbar, #f7f7f7); border-bottom: 1px solid var(--border-regular-control, #c0c0c0);',
                sort = this.sort[0],
                count = this.getSelectedCount();
            this.$head.html('<tr><th style="' + style + '">' + this.getCheckBox(count && count === this.rows.length) + '</th>' + _.map(this.options.recipients.names, function (name, index) {
                var isSorted = sort && sort.name === name;
                return '<th data-column="' + index + '" style="' + style + '"' + (isSorted ? ' aria-sort="' + (sort.isDescending ? 'descending' : 'ascending') + '"' : '') + '>' +
                    Common.Utils.String.htmlEncode(name) + (isSorted ? (sort.isDescending ? ' &#9660;' : ' &#9650;') : '') + '</th>';
            }).join('') + '</tr>');
            this.$head.find('input').prop('indeterminate', count > 0 && count < this.rows.length);
            this.$count.text(this.textCount.replace('%1', count).replace('%2', this.options.recipients.rows.length));
        },

        // Only visible rows are rendered, because a list can be long
        renderRows: function () {
            var recipients = this.options.recipients,
                height = this.ROW_HEIGHT,
                first = Math.max(0, Math.floor(this.$list.scrollTop() / height) - 5),
                last = Math.min(this.rows.length, first + Math.ceil(this.$list.height() / height) + 10),
                getSpace = function (count) {
                    return count > 0 ? '<tr><td style="padding: 0; height: ' + count * height + 'px;" colspan="' + (recipients.names.length + 1) + '"></td></tr>' : '';
                },
                html = getSpace(first);
            for (var pos = first; pos < last; pos++) {
                var index = this.rows[pos],
                    isExcluded = !!this.excluded[index];
                html += '<tr data-pos="' + pos + '" role="row" aria-selected="' + !isExcluded + '" style="cursor: pointer;' +
                    (isExcluded ? ' opacity: 0.5;' : '') + (pos === this.current ? ' background: var(--highlight-button-hover, #e0e0e0);' : '') + '">' +
                    '<td style="height: ' + height + 'px; padding: 0 8px;">' + this.getCheckBox(!isExcluded) + '</td>' +
                    _.map(recipients.names, function (name, column) {
                        return '<td style="height: ' + height + 'px; padding: 0 8px; white-space: nowrap; max-width: 220px; overflow: hidden; text-overflow: ellipsis;">' +
                            Common.Utils.String.htmlEncode(recipients.rows[index][column] || '') + '</td>';
                    }).join('') + '</tr>';
            }
            this.$body.html(html + getSpace(this.rows.length - last));
        },

        toggleRow: function (pos) {
            var index = this.rows[pos];
            if (index === undefined) return;

            if (this.excluded[index])
                delete this.excluded[index];
            else
                this.excluded[index] = true;
            this.renderHead();
            this.renderRows();
        },

        toggleAll: function () {
            var isExclude = this.getSelectedCount() === this.rows.length;
            _.each(this.rows, function (index) {
                if (isExclude)
                    this.excluded[index] = true;
                else
                    delete this.excluded[index];
            }, this);
            this.renderHead();
            this.renderRows();
        },

        // Ascending, descending, as in the file. The previous column is used for the same values
        onSort: function (name) {
            var sort = this.sort[0],
                other = _.filter(this.sort, function (item) { return item.name !== name; });
            if (!sort || sort.name !== name)
                this.sort = [{name: name, isDescending: false}].concat(other).slice(0, 3);
            else if (!sort.isDescending)
                this.sort = [{name: name, isDescending: true}].concat(other);
            else
                this.sort = [];
            this.updateRows();
        },

        onListKeyDown: function (e) {
            var page = Math.floor(this.$list.height() / this.ROW_HEIGHT) - 2,
                shift = {38: -1, 40: 1, 33: -page, 34: page, 36: -this.rows.length, 35: this.rows.length}[e.keyCode];
            if (e.keyCode === Common.UI.Keys.SPACE) {
                this.toggleRow(this.current);
            } else if (shift) {
                this.current = Math.max(0, Math.min(this.current + shift, this.rows.length - 1));
                var top = this.current * this.ROW_HEIGHT,
                    bottom = top + 2 * this.ROW_HEIGHT - this.$list[0].clientHeight;
                this.$list.scrollTop(Math.max(bottom, Math.min(top, this.$list.scrollTop())));
                this.renderRows();
            } else {
                return;
            }
            e.preventDefault();
            e.stopPropagation();
        },

        textTitle: 'Recipients',
        textFilter: 'Show only recipients which match',
        textRecipients: 'Uncheck recipients who don\'t need a letter. Click a column title to sort',
        textCount: 'Selected recipients: %1 of %2',
        textNoFilter: '(No filter)',
        textAnd: 'and',
        textOr: 'or',
        textValue: 'Value',
        textEqual: 'equal to',
        textNotEqual: 'not equal to',
        textContains: 'contains',
        textNotContains: 'does not contain',
        textLess: 'less than',
        textGreater: 'greater than',
        textLessEqual: 'less than or equal',
        textGreaterEqual: 'greater than or equal',
        textEmpty: 'is empty',
        textNotEmpty: 'is not empty'
    }, DE.Views.MailingsRecipientsDialog || {}));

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
